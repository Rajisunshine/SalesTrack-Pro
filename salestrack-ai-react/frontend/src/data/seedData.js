function daysAgo(days) {
  const dt = new Date();
  dt.setDate(dt.getDate() - days);
  return dt.toISOString();
}

export const PAGE_META = {
  dashboard: { title: 'Dashboard', chip: '', grad: 'badge-peach', bg: 'theme-dashboard' },
  products: { title: 'Products', chip: '', grad: 'badge-peach', bg: 'theme-products' },
  customers: { title: 'Customers', chip: '', grad: 'badge-peach', bg: 'theme-customers' },
  orders: { title: 'Orders', chip: '', grad: 'badge-peach', bg: 'theme-orders' },
  inventory: { title: 'Inventory', chip: '', grad: 'badge-peach', bg: 'theme-inventory' },
  reports: { title: 'Sales Reports', chip: '', grad: 'badge-peach', bg: 'theme-reports' },
  notifications: { title: 'Notifications', chip: '', grad: 'badge-peach', bg: 'theme-notifications' },
  shop: { title: 'Customer Shop', chip: 'Storefront', grad: 'badge-peach', bg: 'theme-shop' },
  visualSearch: { title: 'Visual Product Search', chip: 'OpenCV', grad: 'badge-peach', bg: 'theme-shop' },
  coupons: { title: 'Discounts & Coupons', chip: 'Promotions', grad: 'badge-peach', bg: 'theme-coupons' },
  expansion: { title: 'Phase C: Expansion', chip: 'Active', grad: 'badge-peach', bg: 'theme-expansion' },
};

export const I18N = {
  en: {
    dashboard: 'Dashboard',
    products: 'Products',
    customers: 'Customers',
    orders: 'Orders',
    inventory: 'Inventory',
    reports: 'Sales Reports',
    notifications: 'Notifications',
    shop: 'Shop & Checkout',
    coupons: 'Discounts & Coupons',
    expansion: 'Phase C: Expansion',
  },
  es: {
    dashboard: 'Panel',
    products: 'Productos',
    customers: 'Clientes',
    orders: 'Pedidos',
    inventory: 'Inventario',
    reports: 'Reportes',
    notifications: 'Notificaciones',
    shop: 'Tienda',
    coupons: 'Cupones',
    expansion: 'Fase C: Expansión',
  },
  fr: {
    dashboard: 'Tableau',
    products: 'Produits',
    customers: 'Clients',
    orders: 'Commandes',
    inventory: 'Inventaire',
    reports: 'Rapports',
    notifications: 'Notifications',
    shop: 'Boutique',
    coupons: 'Coupons',
    expansion: 'Phase C: Expansion',
  },
};

export const INITIAL_USERS = [
  { id: 'u1', name: 'Alex Rivera', email: 'admin@salestrack.pro', password: 'admin123', role: 'admin' },
  { id: 'u2', name: 'Jamie Chen', email: 'customer@salestrack.pro', password: 'cust123', role: 'customer' },
];

export const INITIAL_PRODUCTS = [
  { id: 'p1', name: 'Aero ANC Headphones', sku: 'ELEC-101', category: 'Electronics', price: 15999, costPrice: 10500, stock: 24, icon: '🎧', image: '/product_images/headphones.png' },
  { id: 'p2', name: 'ErgoFlow Keyboard', sku: 'OFF-204', category: 'Office', price: 8999, costPrice: 5800, stock: 4, icon: '⌨️', image: '/product_images/keyboard.png' },
  { id: 'p3', name: 'Lumina Desk Lamp', sku: 'HOME-302', category: 'Smart Home', price: 3499, costPrice: 2100, stock: 18, icon: '💡', image: '/product_images/lamp.png' },
  { id: 'p4', name: 'PulseFit Smartwatch', sku: 'ELEC-108', category: 'Electronics', price: 24999, costPrice: 17500, stock: 3, icon: '⌚', image: '/product_images/smartwatch.png' },
  { id: 'p5', name: 'Nomad USB-C Hub', sku: 'ACC-410', category: 'Accessories', price: 2499, costPrice: 1400, stock: 42, icon: '🔌', image: '/product_images/usbc_hub.png' },
  { id: 'p6', name: 'EchoSense Thermostat', sku: 'HOME-319', category: 'Smart Home', price: 12499, costPrice: 8200, stock: 11, icon: '🌡️', image: '/product_images/thermostat.png' },
];

export const INITIAL_ORDERS = [
  { id: 'ORD-1041', customerName: 'Jamie Chen', status: 'Delivered', createdAt: daysAgo(5), items: [{ productId: 'p1', name: 'Aero ANC Headphones', price: 15999, qty: 2 }], total: 31998 },
  { id: 'ORD-1042', customerName: 'Marcus Vance', status: 'Delivered', createdAt: daysAgo(4), items: [{ productId: 'p4', name: 'PulseFit Smartwatch', price: 24999, qty: 2 }], total: 49998 },
  { id: 'ORD-1043', customerName: 'Priya Nair', status: 'Shipped', createdAt: daysAgo(2), items: [{ productId: 'p2', name: 'ErgoFlow Keyboard', price: 8999, qty: 1 }], total: 8999 },
  { id: 'ORD-1044', customerName: 'Elena Rostova', status: 'Processing', createdAt: daysAgo(1), items: [{ productId: 'p6', name: 'EchoSense Thermostat', price: 12499, qty: 1 }], total: 12499 },
  { id: 'ORD-1045', customerName: 'Jamie Chen', status: 'Pending', createdAt: daysAgo(0), items: [{ productId: 'p5', name: 'Nomad USB-C Hub', price: 2499, qty: 1 }], total: 2499 },
];

export const INITIAL_COUPONS = [
  { code: 'SAVE10', pct: 10, active: true, uses: 4 },
  { code: 'VIP20', pct: 20, active: true, uses: 2 },
];

export const INITIAL_SUPPLIERS = [
  { id: 's1', name: 'TechCore Wholesale', category: 'Electronics' },
  { id: 's2', name: 'ErgoWorks Supply', category: 'Office & Home' },
];

export const INITIAL_NOTIFICATIONS = [
  { id: 'n1', type: 'inventory', title: 'Auto Low Stock Alert', message: 'ErgoFlow Keyboard (4 left) & PulseFit Smartwatch (3 left) below threshold.', read: false },
  { id: 'n2', type: 'order', title: 'New Order #ORD-1045', message: 'Jamie Chen placed an order for ₹2,499.', read: false },
];
