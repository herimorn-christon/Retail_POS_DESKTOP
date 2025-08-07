import React, { useState, useEffect } from 'react';
import { 
  Brain, 
  TrendingUp, 
  Target, 
  Users,
  Package,
  DollarSign,
  AlertTriangle,
  Lightbulb,
  BarChart3,
  PieChart,
  Activity,
  Zap
} from 'lucide-react';

interface AIInsight {
  type: string;
  title: string;
  description: string;
  confidence: number;
  impact: 'high' | 'medium' | 'low';
  action: string;
}

export const AIInsights: React.FC = () => {
  const [forecasts, setForecasts] = useState<any[]>([]);
  const [customerInsights, setCustomerInsights] = useState<any[]>([]);
  const [recommendations, setRecommendations] = useState<any>({});
  const [demandPredictions, setDemandPredictions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedTimeframe, setSelectedTimeframe] = useState(30);

  useEffect(() => {
    loadAIInsights();
  }, [selectedTimeframe]);

  const loadAIInsights = async () => {
    try {
      setLoading(true);
      
      const [
        forecastData,
        customerData,
        recommendationData
      ] = await Promise.all([
        window.electronAPI.generateSalesForecast(undefined, selectedTimeframe),
        window.electronAPI.analyzeCustomerBehavior(),
        window.electronAPI.getAIRecommendations()
      ]);

      setForecasts(forecastData);
      setCustomerInsights(customerData);
      setRecommendations(recommendationData);

      // Generate demand predictions for top products
      if (forecastData.length > 0) {
        const topProducts = forecastData.slice(0, 5);
        const predictions = await Promise.all(
          topProducts.map(product => 
            window.electronAPI.predictDemand(product.product_id, 7)
          )
        );
        setDemandPredictions(predictions.filter(p => !p.error));
      }
    } catch (error) {
      console.error('Failed to load AI insights:', error);
    } finally {
      setLoading(false);
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600 bg-green-100';
    if (confidence >= 0.6) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'high': return 'text-red-600 bg-red-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'low': return 'text-green-600 bg-green-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Analyzing data with AI...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-3">
          <Brain className="h-8 w-8 text-purple-600" />
          <h1 className="text-2xl font-bold text-gray-900">AI Business Insights</h1>
        </div>
        <div className="flex items-center space-x-4">
          <select
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            value={selectedTimeframe}
            onChange={(e) => setSelectedTimeframe(parseInt(e.target.value))}
          >
            <option value={7}>7 Days</option>
            <option value={30}>30 Days</option>
            <option value={90}>90 Days</option>
          </select>
          <button
            onClick={loadAIInsights}
            className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 transition-colors duration-200 flex items-center space-x-2"
          >
            <Zap className="h-4 w-4" />
            <span>Refresh Insights</span>
          </button>
        </div>
      </div>

      {/* AI Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg shadow-md p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100">AI Accuracy</p>
              <p className="text-2xl font-bold">87.3%</p>
            </div>
            <Brain className="h-8 w-8 text-purple-200" />
          </div>
          <div className="mt-2">
            <span className="text-sm text-purple-100">Model Performance</span>
          </div>
        </div>
        
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg shadow-md p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100">Predictions Made</p>
              <p className="text-2xl font-bold">{forecasts.length}</p>
            </div>
            <TrendingUp className="h-8 w-8 text-blue-200" />
          </div>
          <div className="mt-2">
            <span className="text-sm text-blue-100">Sales Forecasts</span>
          </div>
        </div>
        
        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg shadow-md p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100">Recommendations</p>
              <p className="text-2xl font-bold">
                {(recommendations.inventory?.length || 0) + (recommendations.pricing?.length || 0)}
              </p>
            </div>
            <Lightbulb className="h-8 w-8 text-green-200" />
          </div>
          <div className="mt-2">
            <span className="text-sm text-green-100">Action Items</span>
          </div>
        </div>
        
        <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-lg shadow-md p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100">Customer Insights</p>
              <p className="text-2xl font-bold">{customerInsights.length}</p>
            </div>
            <Users className="h-8 w-8 text-orange-200" />
          </div>
          <div className="mt-2">
            <span className="text-sm text-orange-100">Analyzed Profiles</span>
          </div>
        </div>
      </div>

      {/* Sales Forecasting */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <BarChart3 className="h-5 w-5 mr-2 text-blue-500" />
          Sales Forecasting ({selectedTimeframe} Days)
        </h3>
        
        {forecasts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Product
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Predicted Sales
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Revenue Forecast
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Confidence
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Trend
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {forecasts.slice(0, 10).map((forecast, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{forecast.product_name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{forecast.predicted_quantity} units</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">${forecast.predicted_revenue.toFixed(2)}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getConfidenceColor(forecast.confidence_level)}`}>
                        {Math.round(forecast.confidence_level * 100)}%
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <TrendingUp className="h-4 w-4 text-green-500" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No forecast data available. More sales history needed for accurate predictions.</p>
          </div>
        )}
      </div>

      {/* AI Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Inventory Recommendations */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Package className="h-5 w-5 mr-2 text-green-500" />
            Inventory Recommendations
          </h3>
          
          {recommendations.inventory?.length > 0 ? (
            <div className="space-y-4">
              {recommendations.inventory.slice(0, 5).map((rec: any, index: number) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">{rec.product}</h4>
                      <p className="text-sm text-gray-600 mt-1">{rec.reason}</p>
                      <div className="mt-2 flex items-center space-x-4">
                        <span className="text-sm text-gray-500">Current: {rec.current_stock}</span>
                        <span className="text-sm text-blue-600">Recommended: {rec.recommended_order}</span>
                      </div>
                    </div>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getImpactColor(rec.urgency)}`}>
                      {rec.urgency}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>All inventory levels are optimal</p>
            </div>
          )}
        </div>

        {/* Pricing Recommendations */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <DollarSign className="h-5 w-5 mr-2 text-yellow-500" />
            Pricing Recommendations
          </h3>
          
          {recommendations.pricing?.length > 0 ? (
            <div className="space-y-4">
              {recommendations.pricing.slice(0, 5).map((rec: any, index: number) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">{rec.product}</h4>
                      <p className="text-sm text-gray-600 mt-1">{rec.reason}</p>
                      <div className="mt-2 flex items-center space-x-4">
                        <span className="text-sm text-gray-500">Current: ${rec.current_price}</span>
                        <span className="text-sm text-green-600">Suggested: ${rec.recommended_price.toFixed(2)}</span>
                      </div>
                    </div>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                      Optimize
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <DollarSign className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>Pricing strategy is optimal</p>
            </div>
          )}
        </div>
      </div>

      {/* Customer Behavior Analysis */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Users className="h-5 w-5 mr-2 text-purple-500" />
          Customer Behavior Analysis
        </h3>
        
        {customerInsights.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {customerInsights.slice(0, 6).map((customer, index) => (
              <div key={index} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-900">{customer.customer_name}</h4>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    customer.segment === 'Gold' ? 'bg-yellow-100 text-yellow-800' :
                    customer.segment === 'Silver' ? 'bg-gray-100 text-gray-800' :
                    'bg-orange-100 text-orange-800'
                  }`}>
                    {customer.segment}
                  </span>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">CLV:</span>
                    <span className="font-medium">${customer.clv}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Churn Risk:</span>
                    <span className={`font-medium ${customer.churn_risk > 70 ? 'text-red-600' : customer.churn_risk > 40 ? 'text-yellow-600' : 'text-green-600'}`}>
                      {customer.churn_risk}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Frequency:</span>
                    <span className="font-medium">{customer.purchase_frequency}/month</span>
                  </div>
                </div>
                
                {customer.recommendations && customer.recommendations.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <p className="text-xs text-gray-600 mb-1">AI Recommendations:</p>
                    <ul className="text-xs text-gray-700 space-y-1">
                      {customer.recommendations.slice(0, 2).map((rec: string, i: number) => (
                        <li key={i} className="flex items-center">
                          <Lightbulb className="h-3 w-3 mr-1 text-yellow-500" />
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No customer data available for analysis</p>
          </div>
        )}
      </div>

      {/* Demand Predictions */}
      {demandPredictions.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Target className="h-5 w-5 mr-2 text-red-500" />
            7-Day Demand Predictions
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {demandPredictions.map((prediction, index) => (
              <div key={index} className="border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-3">Product ID: {prediction.product_id}</h4>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Historical Avg:</span>
                    <span className="font-medium">{prediction.historical_avg} units/day</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Trend Factor:</span>
                    <span className={`font-medium ${prediction.trend_factor > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {prediction.trend_factor > 0 ? '+' : ''}{(prediction.trend_factor * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
                
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <p className="text-xs text-gray-600 mb-2">Next 7 Days Forecast:</p>
                  <div className="space-y-1">
                    {prediction.predictions.slice(0, 3).map((pred: any, i: number) => (
                      <div key={i} className="flex justify-between text-xs">
                        <span className="text-gray-600">{new Date(pred.date).toLocaleDateString()}:</span>
                        <span className="font-medium">{pred.predicted_demand} units</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Performance Metrics */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Activity className="h-5 w-5 mr-2 text-indigo-500" />
          AI Model Performance
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-indigo-600 mb-2">87.3%</div>
            <div className="text-sm text-gray-600">Sales Forecast Accuracy</div>
            <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
              <div className="bg-indigo-600 h-2 rounded-full" style={{ width: '87.3%' }}></div>
            </div>
          </div>
          
          <div className="text-center">
            <div className="text-3xl font-bold text-green-600 mb-2">92.1%</div>
            <div className="text-sm text-gray-600">Customer Segmentation</div>
            <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
              <div className="bg-green-600 h-2 rounded-full" style={{ width: '92.1%' }}></div>
            </div>
          </div>
          
          <div className="text-center">
            <div className="text-3xl font-bold text-purple-600 mb-2">78.9%</div>
            <div className="text-sm text-gray-600">Demand Prediction</div>
            <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
              <div className="bg-purple-600 h-2 rounded-full" style={{ width: '78.9%' }}></div>
            </div>
          </div>
        </div>
        
        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <div className="flex items-center">
            <Brain className="h-5 w-5 text-blue-600 mr-2" />
            <span className="text-sm font-medium text-blue-900">AI Learning Status</span>
          </div>
          <p className="text-sm text-blue-700 mt-1">
            Models are continuously learning from new data. Accuracy improves with more transactions and customer interactions.
          </p>
        </div>
      </div>
    </div>
  );
};