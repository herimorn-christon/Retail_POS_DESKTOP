import { contextBridge, ipcRenderer } from 'electron';

export interface ElectronAPI {
  // Authentication
  authenticateUser: (username: string, password: string) => Promise<any>;
  createUser: (userData: any) => Promise<any>;
  getUsers: () => Promise<any[]>;
  updateUser: (id: number, userData: any) => Promise<any>;
  deleteUser: (id: number) => Promise<boolean>;
  
  // Database operations
  getProducts: () => Promise<any[]>;
  addProduct: (product: any) => Promise<any>;
  updateProduct: (id: number, product: any) => Promise<any>;
  deleteProduct: (id: number) => Promise<boolean>;
  
  // Categories
  getCategories: () => Promise<any[]>;
  addCategory: (category: any) => Promise<any>;
  
  // Suppliers
  getSuppliers: () => Promise<any[]>;
  addSupplier: (supplier: any) => Promise<any>;
  
  // Sales operations
  getSales: (filters?: any) => Promise<any[]>;
  addSale: (sale: any) => Promise<any>;
  
  // Customer operations
  getCustomers: () => Promise<any[]>;
  addCustomer: (customer: any) => Promise<any>;
  updateCustomer: (id: number, customer: any) => Promise<any>;
  
  // Expense operations
  getExpenses: (filters?: any) => Promise<any[]>;
  addExpense: (expense: any) => Promise<any>;
  
  // Reports
  getSalesReport: (startDate: string, endDate: string) => Promise<any>;
  getInventoryReport: () => Promise<any>;
  getTaxReport: (startDate: string, endDate: string) => Promise<any>;
  getProfitLossReport: (startDate: string, endDate: string) => Promise<any>;
  getAdvancedAnalytics: (startDate: string, endDate: string) => Promise<any>;
  getStockValuation: () => Promise<any>;
  
  // Notifications
  getNotifications: (userId?: number) => Promise<any[]>;
  markNotificationAsRead: (id: number) => Promise<void>;
  
  // Automation
  executeAutomationRules: () => Promise<void>;
  
  // AI/ML Features
  generateSalesForecast: (productId?: number, days?: number) => Promise<any[]>;
  analyzeCustomerBehavior: (customerId?: number) => Promise<any[]>;
  predictDemand: (productId: number, days?: number) => Promise<any>;
  getAIRecommendations: () => Promise<any>;
  
  // Settings
  getSettings: () => Promise<any>;
  updateSettings: (settings: any) => Promise<any>;
  
  // Utilities
  printReceipt: (receiptData: any) => Promise<void>;
  backupDatabase: (filePath: string) => Promise<boolean>;
  importData: (filePath: string) => Promise<boolean>;
  
  // Navigation
  onNavigate: (callback: (route: string) => void) => void;
  onBackup: (callback: (filePath: string) => void) => void;
  onImport: (callback: (filePath: string) => void) => void;
}

const electronAPI: ElectronAPI = {
  // Authentication
  authenticateUser: (username, password) => ipcRenderer.invoke('authenticate-user', username, password),
  createUser: (userData) => ipcRenderer.invoke('create-user', userData),
  getUsers: () => ipcRenderer.invoke('get-users'),
  updateUser: (id, userData) => ipcRenderer.invoke('update-user', id, userData),
  deleteUser: (id) => ipcRenderer.invoke('delete-user', id),
  
  // Database operations
  getProducts: () => ipcRenderer.invoke('get-products'),
  addProduct: (product) => ipcRenderer.invoke('add-product', product),
  updateProduct: (id, product) => ipcRenderer.invoke('update-product', id, product),
  deleteProduct: (id) => ipcRenderer.invoke('delete-product', id),
  
  // Categories
  getCategories: () => ipcRenderer.invoke('get-categories'),
  addCategory: (category) => ipcRenderer.invoke('add-category', category),
  
  // Suppliers
  getSuppliers: () => ipcRenderer.invoke('get-suppliers'),
  addSupplier: (supplier) => ipcRenderer.invoke('add-supplier', supplier),
  
  // Sales operations
  getSales: (filters) => ipcRenderer.invoke('get-sales', filters),
  addSale: (sale) => ipcRenderer.invoke('add-sale', sale),
  
  // Customer operations
  getCustomers: () => ipcRenderer.invoke('get-customers'),
  addCustomer: (customer) => ipcRenderer.invoke('add-customer', customer),
  updateCustomer: (id, customer) => ipcRenderer.invoke('update-customer', id, customer),
  
  // Expense operations
  getExpenses: (filters) => ipcRenderer.invoke('get-expenses', filters),
  addExpense: (expense) => ipcRenderer.invoke('add-expense', expense),
  
  // Reports
  getSalesReport: (startDate, endDate) => ipcRenderer.invoke('get-sales-report', startDate, endDate),
  getInventoryReport: () => ipcRenderer.invoke('get-inventory-report'),
  getTaxReport: (startDate, endDate) => ipcRenderer.invoke('get-tax-report', startDate, endDate),
  getProfitLossReport: (startDate, endDate) => ipcRenderer.invoke('get-profit-loss-report', startDate, endDate),
  getAdvancedAnalytics: (startDate, endDate) => ipcRenderer.invoke('get-advanced-analytics', startDate, endDate),
  getStockValuation: () => ipcRenderer.invoke('get-stock-valuation'),
  
  // Notifications
  getNotifications: (userId) => ipcRenderer.invoke('get-notifications', userId),
  markNotificationAsRead: (id) => ipcRenderer.invoke('mark-notification-read', id),
  
  // Automation
  executeAutomationRules: () => ipcRenderer.invoke('execute-automation-rules'),
  
  // AI/ML Features
  generateSalesForecast: (productId, days) => ipcRenderer.invoke('generate-sales-forecast', productId, days),
  analyzeCustomerBehavior: (customerId) => ipcRenderer.invoke('analyze-customer-behavior', customerId),
  predictDemand: (productId, days) => ipcRenderer.invoke('predict-demand', productId, days),
  getAIRecommendations: () => ipcRenderer.invoke('get-ai-recommendations'),
  
  // Settings
  getSettings: () => ipcRenderer.invoke('get-settings'),
  updateSettings: (settings) => ipcRenderer.invoke('update-settings', settings),
  
  // Utilities
  printReceipt: (receiptData) => ipcRenderer.invoke('print-receipt', receiptData),
  backupDatabase: (filePath) => ipcRenderer.invoke('backup-database', filePath),
  importData: (filePath) => ipcRenderer.invoke('import-data', filePath),
  
  // Navigation
  onNavigate: (callback) => ipcRenderer.on('navigate-to', (_, route) => callback(route)),
  onBackup: (callback) => ipcRenderer.on('backup-database', (_, filePath) => callback(filePath)),
  onImport: (callback) => ipcRenderer.on('import-data', (_, filePath) => callback(filePath)),
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}