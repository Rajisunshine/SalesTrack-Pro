import React, { useEffect, useMemo, useState } from 'react';
import AuthScreen from './components/AuthScreen';
import CartDrawer from './components/CartDrawer';
import GlobalSearchModal from './components/GlobalSearchModal';
import LanguageDropdown from './components/LanguageDropdown';
import {
  ConfirmModal,
  CouponModal,
  CustomerDetailModal,
  OrderTrackModal,
  ProductDetailModal,
  ProductModal,
  RazorpayModal,
} from './components/Modals';
import Sidebar from './components/Sidebar';
import {
  INITIAL_COUPONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_SUPPLIERS,
  INITIAL_USERS,
  PAGE_META,
} from './data/seedData';
import { getTranslations } from './data/translations';
import { useLocalStorage } from './hooks/useLocalStorage';
import CustomersPage from './pages/CustomersPage';
import DashboardPage from './pages/DashboardPage';
import InventoryPage from './pages/InventoryPage';
import OrdersPage from './pages/OrdersPage';
import ProductsPage from './pages/ProductsPage';
import ReportsPage from './pages/ReportsPage';
import ExpansionPage from './pages/ExpansionPage';
import { CouponsPage, NotificationsPage } from './pages/SecondaryPages';
import ShopPage from './pages/ShopPage';
import VisualSearchPage from './pages/VisualSearchPage';
import { formatINR } from './utils/currency';
import { compute7DayMovingAvgRevenue, computeStockForecasts } from './utils/forecast';
import { downloadOrderInvoicePDF } from './utils/invoicePdf';
import { applyNumericAdjustment, parseNumericInput, roundNumeric } from './utils/numeric';
import { downloadSalesReportPDF } from './utils/pdfExport';

const ITEMS_PER_PAGE = 5;

const IMAGE_BY_SKU = {
  'ELEC-101': '/product_images/headphones.png',
  'OFF-204': '/product_images/keyboard.png',
  'HOME-302': '/product_images/lamp.png',
  'ELEC-108': '/product_images/smartwatch.png',
  'ACC-410': '/product_images/usbc_hub.png',
  'HOME-319': '/product_images/thermostat.png',
};

const ICON_BY_CATEGORY = {
  Electronics: '🎧',
  Office: '⌨️',
  'Smart Home': '💡',
  Accessories: '🔌',
};

function mapBackendItemToProduct(item) {
  return {
    id: item.id,
    name: item.title,
    sku: item.sku || `SKU-${item.id}`,
    category: item.category || 'General',
    price: Number(item.price) || 0,
    costPrice: Number(item.cost_price) || 0,
    stock: Number(item.stock) || 0,
    icon: ICON_BY_CATEGORY[item.category] || '📦',
    image: IMAGE_BY_SKU[item.sku] || '',
    createdAt: item.created_at,
  };
}

export default function App() {
  const [users, setUsers] = useLocalStorage('salestrack_users_v4', INITIAL_USERS);
  const [user, setUser] = useState(null);
  const [activeView, setActiveView] = useLocalStorage('salestrack_view_v3', 'dashboard');
  const [lang, setLang] = useLocalStorage('salestrack_lang_v3', 'en');
  const [darkMode, setDarkMode] = useLocalStorage('salestrack_dark_v3', false);
  const [activeShopId, setActiveShopId] = useLocalStorage('salestrack_shop_v4', 'shop_1');
  const [shops, setShops] = useState([
    { id: 'shop_1', name: 'Main Flagship', location: 'MG Road, Bengaluru', manager: 'Alex Rivera', phone: '+91 98765 43210' },
  ]);
  const [gatewayConfig, setGatewayConfig] = useState({ provider: 'Razorpay', keyId: 'rzp_test_salestrack', hasSecret: false, mode: 'test' });
  const [transactions, setTransactions] = useState([]);
  const [whatsappConfig, setWhatsappConfig] = useState({ phoneNumberId: '', hasToken: false, defaultRecipient: '+91 98765 43210', enabled: true });
  const [whatsappLogs, setWhatsappLogs] = useState([]);
  const [suppliers, setSuppliers] = useState(INITIAL_SUPPLIERS);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [razorpaySession, setRazorpaySession] = useState(null);

  const [products, setProducts] = useLocalStorage('salestrack_products_v4', INITIAL_PRODUCTS);
  const [orders, setOrders] = useLocalStorage('salestrack_orders_v3', INITIAL_ORDERS);
  const [coupons, setCoupons] = useLocalStorage('salestrack_coupons_v3', INITIAL_COUPONS);
  const [notifications, setNotifications] = useLocalStorage('salestrack_notifs_v3', INITIAL_NOTIFICATIONS);
  const [stockHistory, setStockHistory] = useLocalStorage('salestrack_stock_history_v3', []);
  const [cart, setCart] = useLocalStorage('salestrack_cart_v3', []);
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  const [stockAdjustInputs, setStockAdjustInputs] = useState({});
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [insightIdx, setInsightIdx] = useState(0);
  const [reportPeriod, setReportPeriod] = useState('daily');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Filters & Pagination
  const [prodSearch, setProdSearch] = useState('');
  const [prodCat, setProdCat] = useState('all');
  const [prodPage, setProdPage] = useState(1);
  const [custSearch, setCustSearch] = useState('');
  const [shopSearch, setShopSearch] = useState('');
  const [shopCat, setShopCat] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [orderPage, setOrderPage] = useState(1);
  const [notifFilter, setNotifFilter] = useState('all');

  // Modals & Drawers
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [trackingOrder, setTrackingOrder] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [detailProduct, setDetailProduct] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const activeShop = useMemo(
    () => shops.find((s) => s.id === activeShopId)?.name || 'Main Flagship',
    [shops, activeShopId]
  );

  const shopProducts = useMemo(
    () => products.filter((p) => (p.shopId || 'shop_1') === activeShopId),
    [products, activeShopId]
  );

  const shopOrders = useMemo(
    () => orders.filter((o) => (o.shopId || 'shop_1') === activeShopId),
    [orders, activeShopId]
  );

  const apiCall = async (url, options = {}) => {
    const resp = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || 'Request failed');
    return data;
  };

  const loadPhaseCData = async () => {
    try {
      const [sRes, gRes, tRes, wcRes, wlRes, supRes, poRes] = await Promise.all([
        apiCall('/api/shops'),
        apiCall('/api/payments/config'),
        apiCall('/api/payments/transactions'),
        apiCall('/api/whatsapp/config'),
        apiCall('/api/whatsapp/logs'),
        apiCall('/api/suppliers'),
        apiCall('/api/purchase-orders'),
      ]);
      if (sRes.shops?.length) setShops(sRes.shops);
      if (gRes.config) setGatewayConfig(gRes.config);
      if (tRes.transactions) setTransactions(tRes.transactions);
      if (wcRes.config) setWhatsappConfig(wcRes.config);
      if (wlRes.logs) setWhatsappLogs(wlRes.logs);
      if (supRes.suppliers) setSuppliers(supRes.suppliers);
      if (poRes.purchaseOrders) setPurchaseOrders(poRes.purchaseOrders);
    } catch {
      // Backend may be starting up; individual actions will still report errors if unreachable
    }
  };

  const loadItemsFromBackend = async () => {
    try {
      const items = await apiCall('/api/items');
      if (Array.isArray(items)) {
        const mapped = items.map(mapBackendItemToProduct);
        setProducts((prev) => {
          const hasStored = localStorage.getItem('salestrack_products_v4');
          if (!hasStored || prev.length === 0) return mapped;
          const existingIds = new Set(prev.map((p) => String(p.id)));
          const newItems = mapped.filter((m) => !existingIds.has(String(m.id)));
          return newItems.length > 0 ? [...newItems, ...prev] : prev;
        });
      }
    } catch {
      // Backend may be offline; keep localStorage fallback
    }
  };

  useEffect(() => {
    loadItemsFromBackend();
  }, []);

  const triggerWhatsapp = async (eventType, message) => {
    try {
      const res = await apiCall('/api/whatsapp/send', {
        method: 'POST',
        body: JSON.stringify({ eventType, message }),
      });
      if (res.log) setWhatsappLogs((prev) => [res.log, ...prev]);
    } catch {
      // ignore background notification dispatch failure
    }
  };

  const t = getTranslations(lang);

  const toast = (msg) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, msg }]);
    setTimeout(() => setToasts((prev) => prev.filter((item) => item.id !== id)), 2600);
  };

  const addNotif = (type, title, message) => {
    setNotifications((prev) => [{ id: 'n' + Date.now(), type, title, message, read: false }, ...prev]);
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', Boolean(darkMode));
  }, [darkMode]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSelectView = (view) => {
    if (view === activeView) return;
    setIsLoading(true);
    setActiveView(view);
    setTimeout(() => setIsLoading(false), 180);
  };

  const categories = useMemo(
    () => [...new Set(shopProducts.map((p) => p.category))].sort(),
    [shopProducts]
  );

  const validOrders = useMemo(
    () => shopOrders.filter((o) => o.status !== 'Cancelled'),
    [shopOrders]
  );

  const customerStats = useMemo(() => {
    const map = {};
    validOrders.forEach((o) => {
      if (!map[o.customerName]) map[o.customerName] = { name: o.customerName, orders: 0, spent: 0 };
      map[o.customerName].orders += 1;
      map[o.customerName].spent += o.total;
    });
    return Object.values(map).sort((a, b) => b.spent - a.spent);
  }, [validOrders]);

  const lowStockProducts = useMemo(() => shopProducts.filter((p) => p.stock <= 5), [shopProducts]);
  const pendingOrdersCount = useMemo(
    () => shopOrders.filter((o) => o.status === 'Pending' || o.status === 'Processing').length,
    [shopOrders]
  );
  const unreadNotifsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );
  const cartQty = useMemo(() => cart.reduce((s, c) => s + c.qty, 0), [cart]);

  const forecasts = useMemo(() => computeStockForecasts(shopProducts, shopOrders), [shopProducts, shopOrders]);
  const movingAvgRev = useMemo(() => compute7DayMovingAvgRevenue(shopOrders), [shopOrders]);

  const dailySeries = useMemo(() => {
    const labels = [];
    const fullDays = [];
    const values = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      labels.push(d.toLocaleDateString(undefined, { weekday: 'short' }));
      fullDays.push(d.toLocaleDateString(undefined, { weekday: 'long' }));
      values.push(validOrders.filter((o) => o.createdAt.slice(0, 10) === key).reduce((s, o) => s + o.total, 0));
    }
    return { labels, fullDays, values };
  }, [validOrders]);

  const aiInsights = useMemo(() => {
    const lowest = [...lowStockProducts].sort((a, b) => a.stock - b.stock)[0];
    let bestIdx = 0;
    dailySeries.values.forEach((v, idx) => {
      if (v > dailySeries.values[bestIdx]) bestIdx = idx;
    });
    const bestDay = dailySeries.fullDays[bestIdx] || 'Sunday';
    const topCust = customerStats[0]?.name || 'Marcus Vance';
    const totalRev = validOrders.reduce((s, o) => s + o.total, 0);
    const prevWeekRev = 84000;
    const pct = Math.max(1, Math.round(((totalRev - prevWeekRev) / prevWeekRev) * 100));
    return [
      lowest
        ? `Restock ${lowest.name}: only ${lowest.stock} left (~${forecasts[lowest.id]?.daysLeft ?? 1} days left).`
        : `${activeShop}: all products are well stocked.`,
      `${bestDay} is your best sales day.`,
      `${topCust} is your top customer.`,
      `Revenue is up ${pct}% compared to last week.`,
    ];
  }, [lowStockProducts, dailySeries, customerStats, validOrders, activeShop, forecasts]);

  const dateFilteredOrders = useMemo(() => {
    return validOrders.filter((o) => {
      const d = o.createdAt.slice(0, 10);
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      return true;
    });
  }, [validOrders, dateFrom, dateTo]);

  const rankedProducts = useMemo(() => {
    const sales = {};
    const costMap = {};
    shopProducts.forEach((p) => {
      sales[p.id] = { name: p.name, units: 0, rev: 0, profit: 0 };
      costMap[p.id] = p.costPrice ?? Math.round(p.price * 0.65);
    });
    dateFilteredOrders.forEach((o) =>
      o.items.forEach((i) => {
        if (sales[i.productId]) {
          const qty = Number(i.qty) || 0;
          const price = Number(i.price) || 0;
          sales[i.productId].units = roundNumeric(sales[i.productId].units + qty);
          sales[i.productId].rev = roundNumeric(sales[i.productId].rev + price * qty);
          sales[i.productId].profit = roundNumeric(sales[i.productId].profit + (price - costMap[i.productId]) * qty);
        }
      })
    );
    return Object.values(sales).sort((a, b) => b.rev - a.rev);
  }, [shopProducts, dateFilteredOrders]);

  const profitSummary = useMemo(() => {
    const revenue = roundNumeric(dateFilteredOrders.reduce((s, o) => s + Number(o.total || 0), 0));
    const totalProfit = roundNumeric(rankedProducts.reduce((s, p) => s + Number(p.profit || 0), 0));
    const marginPct = revenue > 0 ? Math.round((totalProfit / revenue) * 100) : 0;
    return { revenue, profit: totalProfit, marginPct };
  }, [dateFilteredOrders, rankedProducts]);

  if (!user) {
    return (
      <AuthScreen
        lang={lang}
        onChangeLang={(code) => setLang(code)}
        onLogin={async (credentials) => {
          const res = await apiCall('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials),
          });
          setUser(res.user);
          setActiveView(res.user.role === 'cashier' || res.user.role === 'customer' ? 'shop' : 'dashboard');
        }}
        onRegister={async (payload) => {
          const res = await apiCall('/api/auth/register', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
          setUsers((prev) => [...prev, res.user]);
          setUser(res.user);
          setActiveView(res.user.role === 'cashier' || res.user.role === 'customer' ? 'shop' : 'dashboard');
        }}
      />
    );
  }

  const meta = PAGE_META[activeView] || PAGE_META.dashboard;
  const pageTitle = t.pageTitles[activeView] || meta.title;

  const handleSaveProduct = async (data) => {
    try {
      if (data.id) {
        if (Number.isInteger(Number(data.id)) && Number(data.id) > 0) {
          await apiCall(`/api/items/${data.id}`, {
            method: 'PUT',
            body: JSON.stringify({
              title: data.name,
              sku: data.sku,
              category: data.category,
              price: Number(data.price) || 0,
              cost_price: Number(data.costPrice) || 0,
              stock: Number(data.stock) || 0,
            }),
          });
        }
        setProducts((prev) => prev.map((p) => (p.id === data.id ? data : p)));
        toast(t.toasts.productUpdated);
      } else {
        const created = await apiCall('/api/items', {
          method: 'POST',
          body: JSON.stringify({
            title: data.name,
            sku: data.sku,
            category: data.category,
            price: Number(data.price) || 0,
            cost_price: Number(data.costPrice) || 0,
            stock: Number(data.stock) || 0,
          }),
        });
        setProducts((prev) => [{ ...mapBackendItemToProduct(created), image: data.image || IMAGE_BY_SKU[created.sku] || '', shopId: activeShopId }, ...prev]);
        toast(t.toasts.productAdded);
      }
      setProdModalOpen(false);
      setEditingProduct(null);
    } catch (err) {
      toast(err.message || 'Failed to save product.');
    }
  };

  const handleInventoryAdjust = (id, rawValue) => {
    try {
      const parsed = parseNumericInput(rawValue);
      if (!parsed.valid) {
        toast(parsed.error);
        return;
      }
      const target = products.find((p) => p.id === id);
      if (!target) return;
      const previousStock = Number(target.stock) || 0;
      const delta = parsed.value;
      const nextStock = applyNumericAdjustment(previousStock, delta);

      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          if (delta !== 0 && nextStock <= 5) {
            addNotif('inventory', 'Auto Low Stock Alert', `${p.name} is at ${nextStock} units.`);
            triggerWhatsapp('low_stock', `Low Stock Alert (${activeShop}): ${p.name} has only ${nextStock} units left.`);
          }
          return { ...p, stock: nextStock };
        })
      );
      setStockHistory((prev) => [
        {
          id: 'sh' + Date.now() + Math.random(),
          productId: target.id,
          productName: target.name,
          delta,
          previousStock,
          newStock: nextStock,
          time: new Date().toISOString(),
          user: `${user.name} (${user.role})`,
        },
        ...prev,
      ]);
      setStockAdjustInputs((prev) => ({ ...prev, [id]: '' }));
      toast(`${target.name} ${t.inventory.stock}: ${nextStock}`);
      if (Number.isInteger(Number(id)) && Number(id) > 0) {
        apiCall(`/api/items/${id}/adjust`, {
          method: 'PATCH',
          body: JSON.stringify({ delta, user: `${user.name} (${user.role})` }),
        }).catch(() => {});
      }
    } catch {
      toast('Failed to update stock.');
    }
  };

  const handleAddToCart = (productId) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod || prod.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.productId === productId);
      if (existing) {
        if (existing.qty >= prod.stock) return prev;
        return prev.map((c) => (c.productId === productId ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { productId, qty: 1 }];
    });
    toast(t.toasts.addedToCart);
  };

  const handleUpdateCartQty = (productId, delta) => {
    const prod = products.find((p) => p.id === productId);
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.productId !== productId) return c;
          const next = roundNumeric(Number(c.qty) + Number(delta));
          if (prod && next > Number(prod.stock)) return c;
          return { ...c, qty: next };
        })
        .filter((c) => c.qty > 0)
    );
  };

  const finalizeOrder = (paymentMethod = 'Cash') => {
    const items = cart.map((c) => {
      const p = products.find((x) => x.id === c.productId);
      return { productId: p.id, name: p.name, price: Number(p.price) || 0, qty: Number(c.qty) || 0 };
    });
    setProducts((prev) =>
      prev.map((p) => {
        const ci = cart.find((c) => c.productId === p.id);
        if (!ci) return p;
        const nextStock = applyNumericAdjustment(p.stock, -Number(ci.qty));
        if (nextStock <= 5) {
          addNotif('inventory', 'Auto Low Stock Alert', `${p.name} dropped to ${nextStock} units.`);
          triggerWhatsapp('low_stock', `Low Stock Alert (${activeShop}): ${p.name} dropped to ${nextStock} units.`);
        }
        return { ...p, stock: nextStock };
      })
    );
    const sub = items.reduce((s, i) => s + i.price * i.qty, 0);
    const disc = appliedCoupon ? sub * (appliedCoupon.pct / 100) : 0;
    const taxable = Math.max(0, sub - disc);
    const tax = Math.round(taxable * 0.18);
    if (appliedCoupon) {
      setCoupons((prev) => prev.map((c) => (c.code === appliedCoupon.code ? { ...c, uses: c.uses + 1 } : c)));
    }
    const newOrder = {
      id: 'ORD-' + (1041 + orders.length),
      shopId: activeShopId,
      customerName: user.name,
      status: 'Pending',
      paymentMethod,
      createdAt: new Date().toISOString(),
      items,
      total: Number((taxable + tax).toFixed(2)),
    };
    setOrders((prev) => [newOrder, ...prev]);
    apiCall('/api/orders', { method: 'POST', body: JSON.stringify(newOrder) }).catch(() => {});
    setCart([]);
    setAppliedCoupon(null);
    setCartOpen(false);
    addNotif('order', `New Order ${newOrder.id}`, `${newOrder.customerName} paid ${formatINR(newOrder.total)} (${paymentMethod}).`);
    triggerWhatsapp('order_confirmation', `Order Confirmed: ${newOrder.id} for ${newOrder.customerName} (${formatINR(newOrder.total)}) at ${activeShop}.`);
    toast(`${t.toasts.orderLabel} ${newOrder.id} ${t.toasts.orderPlaced}`);
    handleSelectView('orders');
    return newOrder;
  };

  const handleCheckout = () => {
    try {
      if (cart.length === 0) return toast(t.toasts.cartEmpty);
      finalizeOrder('Cash');
    } catch {
      toast('Checkout failed. Please try again.');
    }
  };

  const handleStartRazorpayCheckout = async () => {
    try {
      if (cart.length === 0) return toast(t.toasts.cartEmpty);
      const sub = cart.reduce((sum, ci) => {
        const prod = products.find((p) => p.id === ci.productId);
        return sum + (prod ? prod.price * ci.qty : 0);
      }, 0);
      const disc = appliedCoupon ? sub * (appliedCoupon.pct / 100) : 0;
      const taxable = Math.max(0, sub - disc);
      const total = taxable + Math.round(taxable * 0.18);
      const nextOrderId = 'ORD-' + (1041 + orders.length);
      const session = await apiCall('/api/payments/razorpay/create-order', {
        method: 'POST',
        body: JSON.stringify({ amount: total, shopId: activeShopId, orderId: nextOrderId }),
      });
      setRazorpaySession({ ...session, pendingOrderId: nextOrderId });
    } catch (err) {
      toast(err.message || 'Unable to start Razorpay checkout.');
    }
  };

  const handleCompleteRazorpay = async (status) => {
    if (!razorpaySession) return;
    try {
      const res = await apiCall('/api/payments/razorpay/verify', {
        method: 'POST',
        body: JSON.stringify({
          transactionId: razorpaySession.transactionId,
          razorpayOrderId: razorpaySession.razorpayOrderId,
          orderId: razorpaySession.pendingOrderId,
          status,
        }),
      });
      if (res.transaction) {
        setTransactions((prev) => [res.transaction, ...prev.filter((x) => x.id !== res.transaction.id)]);
      }
      setRazorpaySession(null);
      if (status === 'paid') {
        const ord = finalizeOrder('Razorpay');
        triggerWhatsapp('payment_success', `Payment Received: ${formatINR(ord.total)} via Razorpay for ${ord.id}.`);
      } else {
        addNotif('order', 'Payment Failed', `Razorpay payment failed for ${razorpaySession.pendingOrderId}.`);
        triggerWhatsapp('payment_failed', `Payment Failed for ${razorpaySession.pendingOrderId} (${formatINR(razorpaySession.amount)}).`);
        toast('Razorpay payment failed. Transaction logged.');
      }
    } catch (err) {
      toast(err.message || 'Payment verification failed.');
    }
  };

  const handleDownloadInvoice = (order) => {
    try {
      downloadOrderInvoicePDF({ order, shopName: `SalesTrack Pro - ${activeShop}` });
      toast(`Invoice INV-${order.id}.pdf downloaded.`);
    } catch {
      toast('Failed to generate invoice PDF.');
    }
  };

  const exportCSV = () => {
    try {
      const csv = [
        ['Order ID', 'Customer', 'Status', 'Total (INR)', 'Date'],
        ...orders.map((o) => [o.id, `"${String(o.customerName).replace(/"/g, '""')}"`, o.status, o.total, o.createdAt]),
      ]
        .map((r) => r.join(','))
        .join('\n');
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'salestrack-report.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast(t.toasts.csvExported);
    } catch {
      toast('Failed to export CSV.');
    }
  };

  const exportPDF = () => {
    try {
      downloadSalesReportPDF({
        orders: dateFilteredOrders,
        totalRevenue: profitSummary.revenue,
        activeShop,
      });
      toast('PDF report downloaded.');
    } catch {
      toast('Failed to export PDF.');
    }
  };

  const reportSeries =
    reportPeriod === 'daily'
      ? { title: t.reports.dailyAnalysis, labels: dailySeries.labels, values: dailySeries.values }
      : reportPeriod === 'weekly'
      ? { title: t.reports.weeklyAnalysis, labels: [`${t.reports.wk} 1`, `${t.reports.wk} 2`, `${t.reports.wk} 3`, t.reports.current], values: [42000, 68500, 84000, profitSummary.revenue] }
      : { title: t.reports.monthlyAnalysis, labels: ['Sep', 'Oct', 'Nov', 'Dec'], values: [115000, 148000, 189000, profitSummary.revenue] };

  const filteredProducts = shopProducts.filter(
    (p) =>
      (!prodSearch ||
        p.name.toLowerCase().includes(prodSearch.toLowerCase()) ||
        p.sku.toLowerCase().includes(prodSearch.toLowerCase())) &&
      (prodCat === 'all' || p.category === prodCat)
  );
  const prodTotalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const safeProdPage = Math.min(prodPage, prodTotalPages);
  const pagedProducts = filteredProducts.slice(
    (safeProdPage - 1) * ITEMS_PER_PAGE,
    safeProdPage * ITEMS_PER_PAGE
  );

  const filteredOrders = shopOrders.filter(
    (o) =>
      (!orderSearch ||
        o.id.toLowerCase().includes(orderSearch.toLowerCase()) ||
        o.customerName.toLowerCase().includes(orderSearch.toLowerCase())) &&
      (orderStatusFilter === 'all' || o.status === orderStatusFilter)
  );
  const orderTotalPages = Math.max(1, Math.ceil(filteredOrders.length / ITEMS_PER_PAGE));
  const safeOrderPage = Math.min(orderPage, orderTotalPages);
  const pagedOrders = filteredOrders.slice(
    (safeOrderPage - 1) * ITEMS_PER_PAGE,
    safeOrderPage * ITEMS_PER_PAGE
  );

  const filteredCustomers = customerStats.filter(
    (c) => !custSearch || c.name.toLowerCase().includes(custSearch.toLowerCase())
  );
  const filteredNotifs = notifications.filter(
    (n) => notifFilter === 'all' || n.type === notifFilter
  );

  return (
    <div className="min-h-screen flex">
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map((item) => (
          <div key={item.id} className="px-3.5 py-2 rounded-xl bg-[#54243F] text-white border border-[#F2A36F]/50 text-xs font-bold shadow-xl">
            {item.msg}
          </div>
        ))}
      </div>

      <Sidebar
        activeView={activeView}
        onSelectView={handleSelectView}
        activeShop={activeShop}
        user={user}
        onLogout={() => setUser(null)}
        pendingOrders={pendingOrdersCount}
        unreadNotifs={unreadNotifsCount}
        lang={lang}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className={`flex-1 flex flex-col min-w-0 transition-colors duration-300 ${meta.bg}`}>
        <header className="bg-white/95 backdrop-blur border-b border-[#F2A36F]/30 px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 sticky top-0 z-20">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="md:hidden px-2 py-1 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 text-[#54243F] text-xs font-bold"
              aria-label="Open menu"
            >
              ☰
            </button>
            <h2 className="text-sm font-extrabold text-[#2B1F24] truncate">{pageTitle}</h2>
            {meta.chip && (
              <span className="text-[11px] px-2.5 py-0.5 rounded-full font-bold badge-peach shrink-0">{meta.chip}</span>
            )}
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="px-2.5 py-1 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 text-xs font-semibold text-[#54243F]"
              title="Global Search (Ctrl+K)"
            >
              🔍 <span className="hidden sm:inline">Ctrl+K</span>
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="px-2.5 py-1 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 text-xs font-bold text-[#54243F]"
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle dark mode"
            >
              {darkMode ? '☀️' : '🌙'}
            </button>
            <LanguageDropdown
              lang={lang}
              label={t.languageLabel}
              onChange={(code, label) => {
                setLang(code);
                toast(`${t.toasts.languageChanged}: ${label}`);
              }}
            />
            <button type="button" onClick={() => setCartOpen(true)} className="px-2.5 sm:px-3 py-1 rounded-lg btn-coral text-xs font-bold flex items-center gap-1.5">
              🛒 <span className="px-1.5 rounded-full badge-peach font-extrabold">{cartQty}</span>
            </button>
            <button type="button" onClick={() => handleSelectView('notifications')} className="px-2.5 sm:px-3 py-1 rounded-lg grad-wine-rose text-xs font-bold flex items-center gap-1.5">
              🔔 {unreadNotifsCount > 0 && <span className="px-1.5 rounded-full badge-peach font-extrabold">{unreadNotifsCount}</span>}
            </button>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-4 max-w-6xl w-full mx-auto space-y-4 min-w-0">
          {isLoading ? (
            <div className="p-8 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm flex items-center justify-center gap-2.5 text-xs font-semibold text-[#54243F]">
              <span className="w-4 h-4 rounded-full border-2 border-[#E66B72] border-t-transparent animate-spin" />
              <span>{t.common.loading}</span>
            </div>
          ) : (
            <>
              {activeView === 'dashboard' && (
                <DashboardPage
                  t={t}
                  aiInsights={aiInsights}
                  insightIdx={insightIdx}
                  onNextInsight={() => setInsightIdx((i) => i + 1)}
                  validOrders={validOrders}
                  ordersCount={shopOrders.length}
                  lowStockProducts={lowStockProducts}
                  customerCount={customerStats.length}
                  dailySeries={dailySeries}
                  forecasts={forecasts}
                  movingAvgRev={movingAvgRev}
                  onNavigate={handleSelectView}
                />
              )}

              {activeView === 'products' && (
                <ProductsPage
                  t={t}
                  userRole={user.role}
                  pagedProducts={pagedProducts}
                  filteredCount={filteredProducts.length}
                  categories={categories}
                  prodSearch={prodSearch}
                  prodCat={prodCat}
                  safeProdPage={safeProdPage}
                  prodTotalPages={prodTotalPages}
                  itemsPerPage={ITEMS_PER_PAGE}
                  onSearchChange={(val) => { setProdSearch(val); setProdPage(1); }}
                  onCatChange={(val) => { setProdCat(val); setProdPage(1); }}
                  onPageChange={setProdPage}
                  onAdd={() => { setEditingProduct(null); setProdModalOpen(true); }}
                  onEdit={(p) => { setEditingProduct(p); setProdModalOpen(true); }}
                  onDelete={(p) => setConfirmDelete({ type: 'product', id: p.id, label: p.name })}
                />
              )}

              {activeView === 'customers' && (
                <CustomersPage
                  t={t}
                  custSearch={custSearch}
                  onSearchChange={setCustSearch}
                  filteredCustomers={filteredCustomers}
                  customerStats={customerStats}
                  onSelectCustomer={setSelectedCustomer}
                />
              )}

              {activeView === 'orders' && (
                <OrdersPage
                  t={t}
                  pagedOrders={pagedOrders}
                  filteredCount={filteredOrders.length}
                  orderSearch={orderSearch}
                  orderStatusFilter={orderStatusFilter}
                  safeOrderPage={safeOrderPage}
                  orderTotalPages={orderTotalPages}
                  itemsPerPage={ITEMS_PER_PAGE}
                  onSearchChange={(val) => { setOrderSearch(val); setOrderPage(1); }}
                  onStatusFilterChange={(val) => { setOrderStatusFilter(val); setOrderPage(1); }}
                  onStatusChange={(orderId, status) => {
                    setOrders((prev) => prev.map((x) => (x.id === orderId ? { ...x, status } : x)));
                    apiCall(`/api/orders/${orderId}/status`, {
                      method: 'PATCH',
                      body: JSON.stringify({ status }),
                    }).catch(() => {});
                    toast(`${t.toasts.orderLabel} ${orderId} -> ${t.orders.statuses[status] || status}`);
                  }}
                  onTrack={setTrackingOrder}
                  onDownloadInvoice={handleDownloadInvoice}
                  onPageChange={setOrderPage}
                />
              )}

              {activeView === 'inventory' && (
                <InventoryPage
                  t={t}
                  products={shopProducts}
                  forecasts={forecasts}
                  stockHistory={stockHistory}
                  stockAdjustInputs={stockAdjustInputs}
                  onInputChange={(id, val) => setStockAdjustInputs((prev) => ({ ...prev, [id]: val }))}
                  onAdjustStock={handleInventoryAdjust}
                />
              )}

              {activeView === 'reports' && (
                <ReportsPage
                  t={t}
                  reportPeriod={reportPeriod}
                  onPeriodChange={setReportPeriod}
                  reportSeries={reportSeries}
                  rankedProducts={rankedProducts}
                  dateFrom={dateFrom}
                  dateTo={dateTo}
                  onDateFromChange={setDateFrom}
                  onDateToChange={setDateTo}
                  onResetDates={() => { setDateFrom(''); setDateTo(''); }}
                  profitSummary={profitSummary}
                  onExportCSV={exportCSV}
                  onExportPDF={exportPDF}
                />
              )}

              {activeView === 'notifications' && (
                <NotificationsPage
                  t={t}
                  notifFilter={notifFilter}
                  onFilterChange={setNotifFilter}
                  filteredNotifs={filteredNotifs}
                  onMarkAllRead={() => setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))}
                  onClearAll={() => setNotifications([])}
                  onMarkRead={(id) => setNotifications((prev) => prev.map((x) => (x.id === id ? { ...x, read: true } : x)))}
                />
              )}

              {activeView === 'shop' && (
                <ShopPage
                  t={t}
                  products={shopProducts}
                  categories={categories}
                  shopSearch={shopSearch}
                  shopCat={shopCat}
                  cartQty={cartQty}
                  onSearchChange={setShopSearch}
                  onCatChange={setShopCat}
                  onOpenCart={() => setCartOpen(true)}
                  onAddToCart={handleAddToCart}
                />
              )}

              {activeView === 'visualSearch' && (
                <VisualSearchPage
                  products={products}
                  onViewDetails={setDetailProduct}
                  onAddToCart={handleAddToCart}
                />
              )}

              {activeView === 'coupons' && (
                <CouponsPage
                  t={t}
                  coupons={coupons}
                  onOpenCreate={() => setCouponModalOpen(true)}
                  onToggleActive={(code) => setCoupons((prev) => prev.map((x) => (x.code === code ? { ...x, active: !x.active } : x)))}
                  onDelete={(c) => setConfirmDelete({ type: 'coupon', id: c.code, label: c.code })}
                />
              )}

              {activeView === 'expansion' && (
                <ExpansionPage
                  shops={shops}
                  activeShopId={activeShopId}
                  onSelectShop={(id) => {
                    setActiveShopId(id);
                    const s = shops.find((x) => x.id === id);
                    toast(`Switched to ${s?.name || id}`);
                  }}
                  onCreateShop={async (form) => {
                    try {
                      const res = await apiCall('/api/shops', { method: 'POST', body: JSON.stringify(form) });
                      setShops((prev) => [...prev, res.shop]);
                      toast(`Shop "${res.shop.name}" created.`);
                    } catch (err) { toast(err.message); }
                  }}
                  onUpdateShop={async (id, form) => {
                    try {
                      const res = await apiCall(`/api/shops/${id}`, { method: 'PUT', body: JSON.stringify(form) });
                      setShops((prev) => prev.map((s) => (s.id === id ? res.shop : s)));
                      toast(`Shop "${res.shop.name}" updated.`);
                    } catch (err) { toast(err.message); }
                  }}
                  onDeleteShop={async (id) => {
                    try {
                      await apiCall(`/api/shops/${id}`, { method: 'DELETE' });
                      setShops((prev) => prev.filter((s) => s.id !== id));
                      if (activeShopId === id) setActiveShopId('shop_1');
                      toast('Shop deleted.');
                    } catch (err) { toast(err.message); }
                  }}
                  products={products}
                  orders={orders}
                  gatewayConfig={gatewayConfig}
                  transactions={transactions}
                  onSaveGatewayConfig={async (cfg) => {
                    try {
                      const res = await apiCall('/api/payments/config', { method: 'POST', body: JSON.stringify(cfg) });
                      setGatewayConfig(res.config);
                      toast('Razorpay configuration saved.');
                    } catch (err) { toast(err.message); }
                  }}
                  onRefreshTransactions={async () => {
                    try {
                      const res = await apiCall('/api/payments/transactions');
                      setTransactions(res.transactions || []);
                      toast('Transactions refreshed.');
                    } catch (err) { toast(err.message); }
                  }}
                  whatsappConfig={whatsappConfig}
                  whatsappLogs={whatsappLogs}
                  onSaveWhatsappConfig={async (cfg) => {
                    try {
                      const res = await apiCall('/api/whatsapp/config', { method: 'POST', body: JSON.stringify(cfg) });
                      setWhatsappConfig(res.config);
                      toast('WhatsApp Cloud API settings saved.');
                    } catch (err) { toast(err.message); }
                  }}
                  onSendWhatsapp={async (payload) => {
                    try {
                      const res = await apiCall('/api/whatsapp/send', { method: 'POST', body: JSON.stringify(payload) });
                      setWhatsappLogs((prev) => [res.log, ...prev]);
                      toast(`WhatsApp notification (${res.log.status}).`);
                    } catch (err) { toast(err.message); }
                  }}
                  suppliers={suppliers}
                  purchaseOrders={purchaseOrders}
                  onCreateSupplier={async (form) => {
                    try {
                      const res = await apiCall('/api/suppliers', { method: 'POST', body: JSON.stringify(form) });
                      setSuppliers((prev) => [...prev, res.supplier]);
                      toast(`Supplier "${res.supplier.name}" added.`);
                    } catch (err) { toast(err.message); }
                  }}
                  onUpdateSupplier={async (id, form) => {
                    try {
                      const res = await apiCall(`/api/suppliers/${id}`, { method: 'PUT', body: JSON.stringify(form) });
                      setSuppliers((prev) => prev.map((s) => (s.id === id ? res.supplier : s)));
                      toast(`Supplier "${res.supplier.name}" updated.`);
                    } catch (err) { toast(err.message); }
                  }}
                  onDeleteSupplier={async (id) => {
                    try {
                      await apiCall(`/api/suppliers/${id}`, { method: 'DELETE' });
                      setSuppliers((prev) => prev.filter((s) => s.id !== id));
                      toast('Supplier deleted.');
                    } catch (err) { toast(err.message); }
                  }}
                  onCreatePO={async (po) => {
                    try {
                      const res = await apiCall('/api/purchase-orders', { method: 'POST', body: JSON.stringify(po) });
                      setPurchaseOrders((prev) => [res.purchaseOrder, ...prev]);
                      const sRes = await apiCall('/api/suppliers');
                      if (sRes.suppliers) setSuppliers(sRes.suppliers);
                      toast(`Purchase Order ${res.purchaseOrder.id} created.`);
                    } catch (err) { toast(err.message); }
                  }}
                  onPayPO={async (poId, amount) => {
                    try {
                      const res = await apiCall(`/api/purchase-orders/${poId}/pay`, { method: 'POST', body: JSON.stringify({ amount }) });
                      setPurchaseOrders((prev) => prev.map((x) => (x.id === poId ? res.purchaseOrder : x)));
                      const sRes = await apiCall('/api/suppliers');
                      if (sRes.suppliers) setSuppliers(sRes.suppliers);
                      toast(`Payment recorded for ${poId}.`);
                    } catch (err) { toast(err.message); }
                  }}
                  onReceivePO={async (po) => {
                    try {
                      const res = await apiCall(`/api/purchase-orders/${po.id}/receive`, { method: 'POST', body: JSON.stringify({}) });
                      setPurchaseOrders((prev) => prev.map((x) => (x.id === po.id ? res.purchaseOrder : x)));
                      if (po.productId) {
                        setProducts((prev) => prev.map((p) => (p.id === po.productId ? { ...p, stock: p.stock + po.qty } : p)));
                      }
                      toast(`${po.id} received & stock updated (+${po.qty}).`);
                    } catch (err) { toast(err.message); }
                  }}
                />
              )}
            </>
          )}
        </main>
      </div>

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        products={products}
        orders={orders}
        customers={customerStats}
        onNavigate={handleSelectView}
      />

      <RazorpayModal
        session={razorpaySession}
        onClose={() => setRazorpaySession(null)}
        onComplete={handleCompleteRazorpay}
      />

      <ProductDetailModal
        product={detailProduct}
        onClose={() => setDetailProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CustomerDetailModal
        customer={selectedCustomer}
        orders={selectedCustomer ? orders.filter((o) => o.customerName === selectedCustomer.name) : []}
        onClose={() => setSelectedCustomer(null)}
      />

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title={t.common.confirmDeleteTitle}
        message={`${t.common.confirmDeleteMsg} "${confirmDelete?.label || ''}"?`}
        cancelLabel={t.common.cancel}
        confirmLabel={t.common.confirmDelete}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          if (confirmDelete.type === 'product') {
            try {
              if (Number.isInteger(Number(confirmDelete.id)) && Number(confirmDelete.id) > 0) {
                await apiCall(`/api/items/${confirmDelete.id}`, { method: 'DELETE' });
              }
              setProducts((prev) => prev.filter((x) => x.id !== confirmDelete.id));
              toast(t.toasts.productDeleted);
            } catch (err) {
              toast(err.message || 'Failed to delete product.');
            }
          } else if (confirmDelete.type === 'coupon') {
            setCoupons((prev) => prev.filter((x) => x.code !== confirmDelete.id));
            toast('Coupon deleted.');
          }
          setConfirmDelete(null);
        }}
      />

      <ProductModal open={prodModalOpen} product={editingProduct} onClose={() => setProdModalOpen(false)} onSave={handleSaveProduct} lang={lang} />
      <CouponModal open={couponModalOpen} onClose={() => setCouponModalOpen(false)} onSave={(c) => { setCoupons((prev) => [c, ...prev]); setCouponModalOpen(false); toast(t.toasts.couponCreated); }} lang={lang} />
      <OrderTrackModal order={trackingOrder} onClose={() => setTrackingOrder(null)} onDownloadInvoice={handleDownloadInvoice} lang={lang} />
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        products={products}
        appliedCoupon={appliedCoupon}
        onUpdateQty={handleUpdateCartQty}
        onApplyCoupon={(code) => {
          const found = coupons.find((c) => c.code === code.trim().toUpperCase() && c.active);
          if (!found) return toast(t.toasts.invalidCoupon);
          setAppliedCoupon(found);
          toast(`${t.toasts.applied} ${found.code} (${found.pct}% ${t.toasts.off})`);
        }}
        onCheckout={handleCheckout}
        onCheckoutRazorpay={handleStartRazorpayCheckout}
        lang={lang}
      />
    </div>
  );
}
