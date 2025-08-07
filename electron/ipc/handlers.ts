import { ipcMain } from 'electron';
import { DatabaseService } from '../database/DatabaseService';

export function setupIpcHandlers(db: DatabaseService) {
  // Authentication handlers
  ipcMain.handle('authenticate-user', async (event, username, password) => {
    return await db.authenticateUser(username, password);
  });

  ipcMain.handle('create-user', async (event, userData) => {
    return await db.createUser(userData);
  });

  ipcMain.handle('get-users', async () => {
    return await db.getUsers();
  });

  ipcMain.handle('update-user', async (event, id, userData) => {
    return await db.updateUser(id, userData);
  });

  ipcMain.handle('delete-user', async (event, id) => {
    return await db.deleteUser(id);
  });

  // Category handlers
  ipcMain.handle('get-categories', async () => {
    return await db.getCategories();
  });

  ipcMain.handle('add-category', async (event, category) => {
    return await db.addCategory(category);
  });

  // Supplier handlers
  ipcMain.handle('get-suppliers', async () => {
    return await db.getSuppliers();
  });

  ipcMain.handle('add-supplier', async (event, supplier) => {
    return await db.addSupplier(supplier);
  });

  // Product handlers
  ipcMain.handle('get-products', async () => {
    return await db.getProducts();
  });

  ipcMain.handle('add-product', async (event, product) => {
    return await db.addProduct(product);
  });

  ipcMain.handle('update-product', async (event, id, product) => {
    return await db.updateProduct(id, product);
  });

  ipcMain.handle('delete-product', async (event, id) => {
    return await db.deleteProduct(id);
  });

  // Customer handlers
  ipcMain.handle('get-customers', async () => {
    return await db.getCustomers();
  });

  ipcMain.handle('add-customer', async (event, customer) => {
    return await db.addCustomer(customer);
  });

  ipcMain.handle('update-customer', async (event, id, customer) => {
    return await db.updateCustomer(id, customer);
  });

  // Sales handlers
  ipcMain.handle('get-sales', async (event, filters) => {
    return await db.getSales(filters);
  });

  ipcMain.handle('add-sale', async (event, sale) => {
    return await db.addSale(sale);
  });

  // Expense handlers
  ipcMain.handle('get-expenses', async (event, filters) => {
    return await db.getExpenses(filters);
  });

  ipcMain.handle('add-expense', async (event, expense) => {
    return await db.addExpense(expense);
  });

  // Settings handlers
  ipcMain.handle('get-settings', async () => {
    return await db.getSettings();
  });

  ipcMain.handle('update-settings', async (event, settings) => {
    return await db.updateSettings(settings);
  });

  // Reports handlers
  ipcMain.handle('get-sales-report', async (event, startDate, endDate) => {
    return await db.getSales({ startDate, endDate });
  });

  ipcMain.handle('get-inventory-report', async () => {
    return await db.getProducts();
  });

  ipcMain.handle('get-tax-report', async (event, startDate, endDate) => {
    const sales = await db.getSales({ startDate, endDate });
    const taxSummary = sales.reduce((acc, sale) => {
      acc.totalSales += sale.total_amount;
      acc.totalTax += sale.tax_amount;
      return acc;
    }, { totalSales: 0, totalTax: 0 });
    
    return { sales, taxSummary };
  });

  // Advanced Analytics handlers
  ipcMain.handle('get-profit-loss-report', async (event, startDate, endDate) => {
    return await db.getProfitLossReport(startDate, endDate);
  });

  ipcMain.handle('get-advanced-analytics', async (event, startDate, endDate) => {
    return await db.getAdvancedAnalytics(startDate, endDate);
  });

  ipcMain.handle('get-stock-valuation', async () => {
    return await db.getStockValuation();
  });

  // Notification handlers
  ipcMain.handle('get-notifications', async (event, userId) => {
    return await db.getNotifications(userId);
  });

  ipcMain.handle('mark-notification-read', async (event, id) => {
    return await db.markNotificationAsRead(id);
  });

  // Automation handlers
  ipcMain.handle('execute-automation-rules', async () => {
    return await db.executeAutomationRules();
  });

  // AI/ML handlers
  ipcMain.handle('generate-sales-forecast', async (event, productId, days) => {
    return await db.generateSalesForecast(productId, days);
  });

  ipcMain.handle('analyze-customer-behavior', async (event, customerId) => {
    return await db.analyzeCustomerBehavior(customerId);
  });

  ipcMain.handle('predict-demand', async (event, productId, days) => {
    return await db.predictDemand(productId, days);
  });

  ipcMain.handle('get-ai-recommendations', async () => {
    return await db.getAIRecommendations();
  });

  // Utility handlers
  ipcMain.handle('backup-database', async (event, filePath) => {
    return await db.backup(filePath);
  });

  ipcMain.handle('print-receipt', async (event, receiptData) => {
    // TODO: Implement receipt printing
    console.log('Printing receipt:', receiptData);
    return true;
  });

  ipcMain.handle('import-data', async (event, filePath) => {
    // TODO: Implement data import
    console.log('Importing data from:', filePath);
    return true;
  });
}