import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Download, 
  TrendingUp, 
  TrendingDown,
  BarChart3,
  PieChart,
  FileText,
  Calculator,
  DollarSign,
  Package,
  Users,
  Receipt
} from 'lucide-react';

interface ReportData {
  salesReport?: any;
  inventoryReport?: any[];
  taxReport?: any;
  profitLossReport?: any;
}

export const Reports: React.FC = () => {
  const [reportData, setReportData] = useState<ReportData>({});
  const [selectedReport, setSelectedReport] = useState('profit-loss');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Set default dates (last 30 days)
    const today = new Date();
    const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    setStartDate(thirtyDaysAgo.toISOString().split('T')[0]);
    setEndDate(today.toISOString().split('T')[0]);
  }, []);

  useEffect(() => {
    if (startDate && endDate) {
      loadReports();
    }
  }, [startDate, endDate, selectedReport]);

  const loadReports = async () => {
    try {
      setLoading(true);
      
      if (selectedReport === 'profit-loss') {
        const profitLossReport = await window.electronAPI.getProfitLossReport(startDate, endDate);
        setReportData({ profitLossReport });
      } else if (selectedReport === 'sales') {
        const salesReport = await window.electronAPI.getSalesReport(startDate, endDate);
        setReportData({ salesReport });
      } else if (selectedReport === 'inventory') {
        const inventoryReport = await window.electronAPI.getInventoryReport();
        setReportData({ inventoryReport });
      } else if (selectedReport === 'tax') {
        const taxReport = await window.electronAPI.getTaxReport(startDate, endDate);
        setReportData({ taxReport });
      }
    } catch (error) {
      console.error('Failed to load reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportReport = () => {
    // TODO: Implement export functionality
    console.log('Exporting report...');
  };

  const reportTypes = [
    { id: 'profit-loss', name: 'Profit & Loss', icon: DollarSign, description: 'Comprehensive P&L statement' },
    { id: 'sales', name: 'Sales Report', icon: TrendingUp, description: 'Sales performance analysis' },
    { id: 'inventory', name: 'Inventory Report', icon: Package, description: 'Stock levels and valuation' },
    { id: 'tax', name: 'Tax Report', icon: Calculator, description: 'Tax collection summary' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Business Reports</h1>
        <button
          onClick={exportReport}
          className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors duration-200 flex items-center space-x-2"
        >
          <Download className="h-4 w-4" />
          <span>Export Report</span>
        </button>
      </div>

      {/* Report Type Selection */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {reportTypes.map((type) => {
            const Icon = type.icon;
            return (
              <button
                key={type.id}
                onClick={() => setSelectedReport(type.id)}
                className={`p-4 rounded-lg border-2 transition-all duration-200 ${
                  selectedReport === type.id
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-200 hover:border-gray-300 text-gray-700'
                }`}
              >
                <Icon className="h-8 w-8 mx-auto mb-2" />
                <h3 className="font-medium">{type.name}</h3>
                <p className="text-xs mt-1 opacity-75">{type.description}</p>
              </button>
            );
          })}
        </div>

        {/* Date Range Selection */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex items-center space-x-2">
            <Calendar className="h-4 w-4 text-gray-400" />
            <input
              type="date"
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-gray-500">to</span>
            <input
              type="date"
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-gray-600">Loading report...</span>
        </div>
      )}

      {/* Profit & Loss Report */}
      {selectedReport === 'profit-loss' && reportData.profitLossReport && !loading && (
        <div className="space-y-6">
          {/* P&L Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                  <p className="text-2xl font-bold text-green-600">
                    ${reportData.profitLossReport.revenue.toFixed(2)}
                  </p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-500" />
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Cost of Goods Sold</p>
                  <p className="text-2xl font-bold text-orange-600">
                    ${reportData.profitLossReport.cogs.toFixed(2)}
                  </p>
                </div>
                <Package className="h-8 w-8 text-orange-500" />
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Gross Profit</p>
                  <p className="text-2xl font-bold text-blue-600">
                    ${reportData.profitLossReport.grossProfit.toFixed(2)}
                  </p>
                </div>
                <BarChart3 className="h-8 w-8 text-blue-500" />
              </div>
              <div className="mt-2">
                <span className="text-sm text-gray-600">
                  Margin: {reportData.profitLossReport.grossProfitMargin.toFixed(1)}%
                </span>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Net Profit</p>
                  <p className={`text-2xl font-bold ${
                    reportData.profitLossReport.netProfit >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    ${reportData.profitLossReport.netProfit.toFixed(2)}
                  </p>
                </div>
                {reportData.profitLossReport.netProfit >= 0 ? (
                  <TrendingUp className="h-8 w-8 text-green-500" />
                ) : (
                  <TrendingDown className="h-8 w-8 text-red-500" />
                )}
              </div>
              <div className="mt-2">
                <span className="text-sm text-gray-600">
                  Margin: {reportData.profitLossReport.netProfitMargin.toFixed(1)}%
                </span>
              </div>
            </div>
          </div>

          {/* Detailed P&L Statement */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Profit & Loss Statement</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-gray-200">
                <span className="font-medium text-gray-900">Revenue</span>
                <span className="font-bold text-green-600">
                  ${reportData.profitLossReport.revenue.toFixed(2)}
                </span>
              </div>
              
              <div className="flex justify-between items-center py-2 border-b border-gray-200">
                <span className="text-gray-700 ml-4">Less: Cost of Goods Sold</span>
                <span className="text-red-600">
                  (${reportData.profitLossReport.cogs.toFixed(2)})
                </span>
              </div>
              
              <div className="flex justify-between items-center py-2 border-b border-gray-200 bg-blue-50">
                <span className="font-medium text-blue-900">Gross Profit</span>
                <span className="font-bold text-blue-600">
                  ${reportData.profitLossReport.grossProfit.toFixed(2)}
                </span>
              </div>
              
              <div className="flex justify-between items-center py-2 border-b border-gray-200">
                <span className="text-gray-700 ml-4">Less: Operating Expenses</span>
                <span className="text-red-600">
                  (${reportData.profitLossReport.expenses.toFixed(2)})
                </span>
              </div>
              
              <div className="flex justify-between items-center py-3 border-t-2 border-gray-300 bg-gray-50">
                <span className="font-bold text-gray-900 text-lg">Net Profit</span>
                <span className={`font-bold text-lg ${
                  reportData.profitLossReport.netProfit >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  ${reportData.profitLossReport.netProfit.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Expense Breakdown */}
          {reportData.profitLossReport.expensesByCategory && reportData.profitLossReport.expensesByCategory.length > 0 && (
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Expense Breakdown by Category</h3>
              <div className="space-y-3">
                {reportData.profitLossReport.expensesByCategory.map((expense: any) => (
                  <div key={expense.category} className="flex items-center justify-between">
                    <span className="text-gray-700">{expense.category}</span>
                    <span className="font-medium text-gray-900">${expense.category_total.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sales Report */}
      {selectedReport === 'sales' && reportData.salesReport && !loading && (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Sales Report</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Invoice
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Payment
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {reportData.salesReport.map((sale: any) => (
                  <tr key={sale.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {sale.invoice_number || `#${sale.id}`}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {sale.customer_name || 'Walk-in Customer'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(sale.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      ${sale.total_amount.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        {sale.payment_method}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Inventory Report */}
      {selectedReport === 'inventory' && reportData.inventoryReport && !loading && (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Inventory Report</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Product
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    SKU
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Stock
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Cost Value
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Selling Value
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {reportData.inventoryReport.map((product: any) => (
                  <tr key={product.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{product.name}</div>
                      <div className="text-sm text-gray-500">{product.category_name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {product.sku}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {product.stock_quantity}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      ${(product.cost_price * product.stock_quantity).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      ${(product.selling_price * product.stock_quantity).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        product.stock_quantity <= 0 ? 'bg-red-100 text-red-800' :
                        product.stock_quantity <= product.min_stock_level ? 'bg-orange-100 text-orange-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {product.stock_quantity <= 0 ? 'Out of Stock' :
                         product.stock_quantity <= product.min_stock_level ? 'Low Stock' :
                         'In Stock'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tax Report */}
      {selectedReport === 'tax' && reportData.taxReport && !loading && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Tax Summary</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-900">
                  ${reportData.taxReport.taxSummary.totalSales.toFixed(2)}
                </p>
                <p className="text-sm text-gray-600">Total Sales</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600">
                  ${reportData.taxReport.taxSummary.totalTax.toFixed(2)}
                </p>
                <p className="text-sm text-gray-600">Total Tax Collected</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">
                  {reportData.taxReport.taxSummary.totalSales > 0 ? 
                    ((reportData.taxReport.taxSummary.totalTax / reportData.taxReport.taxSummary.totalSales) * 100).toFixed(1) : 0}%
                </p>
                <p className="text-sm text-gray-600">Average Tax Rate</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};