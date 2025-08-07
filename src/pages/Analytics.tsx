import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Package, 
  Users,
  Calendar,
  BarChart3,
  PieChart,
  Target,
  Award
} from 'lucide-react';

interface AnalyticsData {
  profitLoss: any;
  topProducts: any[];
  salesByCategory: any[];
  topCustomers: any[];
  hourlySales: any[];
  stockValuation: any;
}

export const Analytics: React.FC = () => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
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
      loadAnalytics();
    }
  }, [startDate, endDate]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      
      const [profitLoss, advancedAnalytics, stockValuation] = await Promise.all([
        window.electronAPI.getProfitLossReport(startDate, endDate),
        window.electronAPI.getAdvancedAnalytics(startDate, endDate),
        window.electronAPI.getStockValuation()
      ]);

      setAnalyticsData({
        profitLoss,
        topProducts: advancedAnalytics.topProducts,
        salesByCategory: advancedAnalytics.salesByCategory,
        topCustomers: advancedAnalytics.topCustomers,
        hourlySales: advancedAnalytics.hourlySales,
        stockValuation
      });
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!analyticsData) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <p className="text-gray-500">No data available</p>
      </div>
    );
  }

  const { profitLoss, topProducts, salesByCategory, topCustomers, hourlySales, stockValuation } = analyticsData;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Business Analytics</h1>
        <div className="flex items-center space-x-4">
          <input
            type="date"
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <span className="text-gray-500">to</span>
          <input
            type="date"
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
      </div>

      {/* Profit & Loss Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Revenue</p>
              <p className="text-2xl font-bold text-green-600">${profitLoss.revenue.toFixed(2)}</p>
            </div>
            <DollarSign className="h-8 w-8 text-green-500" />
          </div>
          <div className="mt-2 flex items-center">
            <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
            <span className="text-sm text-green-600">Revenue</span>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Gross Profit</p>
              <p className="text-2xl font-bold text-blue-600">${profitLoss.grossProfit.toFixed(2)}</p>
            </div>
            <TrendingUp className="h-8 w-8 text-blue-500" />
          </div>
          <div className="mt-2">
            <span className="text-sm text-gray-600">
              Margin: {profitLoss.grossProfitMargin.toFixed(1)}%
            </span>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Net Profit</p>
              <p className={`text-2xl font-bold ${profitLoss.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                ${profitLoss.netProfit.toFixed(2)}
              </p>
            </div>
            {profitLoss.netProfit >= 0 ? (
              <TrendingUp className="h-8 w-8 text-green-500" />
            ) : (
              <TrendingDown className="h-8 w-8 text-red-500" />
            )}
          </div>
          <div className="mt-2">
            <span className="text-sm text-gray-600">
              Margin: {profitLoss.netProfitMargin.toFixed(1)}%
            </span>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Expenses</p>
              <p className="text-2xl font-bold text-red-600">${profitLoss.expenses.toFixed(2)}</p>
            </div>
            <TrendingDown className="h-8 w-8 text-red-500" />
          </div>
          <div className="mt-2">
            <span className="text-sm text-gray-600">Operating costs</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Award className="h-5 w-5 mr-2 text-yellow-500" />
            Top Selling Products
          </h3>
          <div className="space-y-4">
            {topProducts.slice(0, 5).map((product, index) => (
              <div key={product.sku} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold ${
                    index === 0 ? 'bg-yellow-500' : 
                    index === 1 ? 'bg-gray-400' : 
                    index === 2 ? 'bg-orange-500' : 'bg-blue-500'
                  }`}>
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{product.name}</p>
                    <p className="text-sm text-gray-500">SKU: {product.sku}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gray-900">{product.total_quantity} sold</p>
                  <p className="text-sm text-green-600">${product.total_revenue.toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sales by Category */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <PieChart className="h-5 w-5 mr-2 text-blue-500" />
            Sales by Category
          </h3>
          <div className="space-y-4">
            {salesByCategory.map((category, index) => {
              const colors = ['bg-blue-500', 'bg-green-500', 'bg-yellow-500', 'bg-purple-500', 'bg-red-500'];
              const color = colors[index % colors.length];
              
              return (
                <div key={category.category_name} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-4 h-4 rounded-full ${color}`}></div>
                    <span className="font-medium text-gray-900">{category.category_name}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900">${category.total_revenue.toFixed(2)}</p>
                    <p className="text-sm text-gray-500">{category.total_quantity} items</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Additional Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Customers */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Users className="h-5 w-5 mr-2 text-purple-500" />
            Top Customers
          </h3>
          <div className="space-y-4">
            {topCustomers.slice(0, 5).map((customer, index) => (
              <div key={customer.customer_code} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                    <Users className="h-4 w-4 text-purple-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{customer.name}</p>
                    <p className="text-sm text-gray-500">{customer.customer_code}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gray-900">${customer.total_spent.toFixed(2)}</p>
                  <p className="text-sm text-gray-500">{customer.total_orders} orders</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Stock Valuation */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Package className="h-5 w-5 mr-2 text-green-500" />
            Stock Valuation
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Total Cost Value:</span>
              <span className="font-bold text-gray-900">${stockValuation.totalCostValue.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Total Selling Value:</span>
              <span className="font-bold text-green-600">${stockValuation.totalSellingValue.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Potential Profit:</span>
              <span className="font-bold text-blue-600">${stockValuation.potentialProfit.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Profit Margin:</span>
              <span className="font-bold text-purple-600">{stockValuation.profitMargin.toFixed(1)}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Hourly Sales Pattern */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <BarChart3 className="h-5 w-5 mr-2 text-indigo-500" />
          Sales Pattern by Hour
        </h3>
        <div className="grid grid-cols-12 gap-2">
          {Array.from({ length: 24 }, (_, hour) => {
            const hourData = hourlySales.find(h => parseInt(h.hour) === hour);
            const maxAmount = Math.max(...hourlySales.map(h => h.total_amount));
            const height = hourData ? (hourData.total_amount / maxAmount) * 100 : 0;
            
            return (
              <div key={hour} className="flex flex-col items-center">
                <div className="w-full bg-gray-200 rounded-t" style={{ height: '100px' }}>
                  <div 
                    className="w-full bg-blue-500 rounded-t transition-all duration-300"
                    style={{ height: `${height}%`, marginTop: `${100 - height}%` }}
                    title={`${hour}:00 - $${hourData?.total_amount.toFixed(2) || '0.00'}`}
                  ></div>
                </div>
                <span className="text-xs text-gray-600 mt-1">{hour}</span>
              </div>
            );
          })}
        </div>
        <div className="mt-4 text-center text-sm text-gray-600">
          Hover over bars to see sales amount for each hour
        </div>
      </div>

      {/* Key Insights */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Target className="h-5 w-5 mr-2 text-red-500" />
          Key Business Insights
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-4 bg-blue-50 rounded-lg">
            <h4 className="font-medium text-blue-900 mb-2">Revenue Performance</h4>
            <p className="text-sm text-blue-700">
              {profitLoss.revenue > 0 ? 
                `Strong revenue of $${profitLoss.revenue.toFixed(2)} with ${profitLoss.totalTransactions} transactions` :
                'No revenue recorded for this period'
              }
            </p>
          </div>
          
          <div className="p-4 bg-green-50 rounded-lg">
            <h4 className="font-medium text-green-900 mb-2">Profitability</h4>
            <p className="text-sm text-green-700">
              {profitLoss.netProfit >= 0 ? 
                `Profitable with ${profitLoss.netProfitMargin.toFixed(1)}% net margin` :
                `Loss of $${Math.abs(profitLoss.netProfit).toFixed(2)} - review expenses`
              }
            </p>
          </div>
          
          <div className="p-4 bg-purple-50 rounded-lg">
            <h4 className="font-medium text-purple-900 mb-2">Inventory Health</h4>
            <p className="text-sm text-purple-700">
              Stock worth $${stockValuation.totalCostValue.toFixed(2)} with {stockValuation.profitMargin.toFixed(1)}% potential margin
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};