import * as sqlite3 from 'sqlite3';
import * as path from 'path';
import * as fs from 'fs';
import { app } from 'electron';
import * as crypto from 'crypto';

export class DatabaseService {
  private db!: sqlite3.Database;
  private dbPath: string;

  constructor() {
    const userDataPath = app.getPath('userData');
    
    // Ensure the directory exists
    if (!fs.existsSync(userDataPath)) {
      fs.mkdirSync(userDataPath, { recursive: true });
    }
    
    this.dbPath = path.join(userDataPath, 'pos_system.db');
    console.log('Database path:', this.dbPath);
  }

  async initialize(): Promise<void> {
    return new Promise((resolve, reject) => {
      // Enable verbose mode for debugging
      sqlite3.verbose();
      
      this.db = new sqlite3.Database(this.dbPath, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, async (err) => {
        if (err) {
          console.error('Database connection error:', err);
          reject(err);
          return;
        }
        
        console.log('Database connected successfully');
        
        try {
          // Enable foreign keys
          await this.run('PRAGMA foreign_keys = ON');
          await this.run('PRAGMA journal_mode = WAL');
          
          await this.createTables();
          await this.insertDefaultData();
          await this.setupAutomation();
          await this.initializeAI();
          
          console.log('Database initialized successfully');
          resolve();
        } catch (error) {
          console.error('Database initialization error:', error);
          reject(error);
        }
      });
    });
  }

  private async createTables(): Promise<void> {
    const tables = [
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        role TEXT DEFAULT 'cashier',
        is_active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      `CREATE TABLE IF NOT EXISTS suppliers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        contact_person TEXT,
        email TEXT,
        phone TEXT,
        address TEXT,
        gst_number TEXT,
        payment_terms TEXT DEFAULT 'Net 30',
        is_active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      `CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        description TEXT,
        parent_id INTEGER,
        is_active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (parent_id) REFERENCES categories (id)
      )`,

      `CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        sku TEXT UNIQUE,
        barcode TEXT UNIQUE,
        category_id INTEGER,
        supplier_id INTEGER,
        unit_of_measure TEXT DEFAULT 'pcs',
        selling_price REAL NOT NULL,
        cost_price REAL DEFAULT 0,
        mrp REAL,
        stock_quantity INTEGER DEFAULT 0,
        min_stock_level INTEGER DEFAULT 0,
        max_stock_level INTEGER DEFAULT 1000,
        tax_rate REAL DEFAULT 0,
        discount_rate REAL DEFAULT 0,
        expiry_date DATE,
        location TEXT,
        is_active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES categories (id),
        FOREIGN KEY (supplier_id) REFERENCES suppliers (id)
      )`,

      `CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_code TEXT UNIQUE,
        name TEXT NOT NULL,
        email TEXT,
        phone TEXT,
        address TEXT,
        city TEXT,
        state TEXT,
        pincode TEXT,
        gst_number TEXT,
        credit_limit REAL DEFAULT 0,
        outstanding_balance REAL DEFAULT 0,
        customer_type TEXT DEFAULT 'retail',
        discount_percentage REAL DEFAULT 0,
        loyalty_points INTEGER DEFAULT 0,
        is_active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS sales (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invoice_number TEXT UNIQUE NOT NULL,
        customer_id INTEGER,
        user_id INTEGER,
        sale_date DATE DEFAULT CURRENT_DATE,
        subtotal REAL NOT NULL,
        tax_amount REAL DEFAULT 0,
        discount_amount REAL DEFAULT 0,
        total_amount REAL NOT NULL,
        paid_amount REAL DEFAULT 0,
        balance_amount REAL DEFAULT 0,
        payment_method TEXT DEFAULT 'cash',
        payment_status TEXT DEFAULT 'paid',
        status TEXT DEFAULT 'completed',
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers (id),
        FOREIGN KEY (user_id) REFERENCES users (id)
      )`,
      
      `CREATE TABLE IF NOT EXISTS sale_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sale_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL,
        unit_price REAL NOT NULL,
        cost_price REAL NOT NULL,
        discount_amount REAL DEFAULT 0,
        tax_amount REAL DEFAULT 0,
        total_price REAL NOT NULL,
        profit_amount REAL NOT NULL,
        FOREIGN KEY (sale_id) REFERENCES sales (id),
        FOREIGN KEY (product_id) REFERENCES products (id)
      )`,

      `CREATE TABLE IF NOT EXISTS expenses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category TEXT NOT NULL,
        description TEXT NOT NULL,
        amount REAL NOT NULL,
        expense_date DATE DEFAULT CURRENT_DATE,
        payment_method TEXT DEFAULT 'cash',
        receipt_number TEXT,
        vendor TEXT,
        is_recurring INTEGER DEFAULT 0,
        user_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
      )`,

      `CREATE TABLE IF NOT EXISTS stock_movements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        movement_type TEXT NOT NULL,
        quantity INTEGER NOT NULL,
        reference_type TEXT,
        reference_id INTEGER,
        cost_price REAL,
        notes TEXT,
        user_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products (id),
        FOREIGN KEY (user_id) REFERENCES users (id)
      )`,

      `CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        type TEXT DEFAULT 'info',
        is_read INTEGER DEFAULT 0,
        user_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
      )`,

      `CREATE TABLE IF NOT EXISTS automation_rules (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        conditions TEXT NOT NULL,
        actions TEXT NOT NULL,
        is_active INTEGER DEFAULT 1,
        last_executed DATETIME,
        execution_count INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      `CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        action TEXT NOT NULL,
        table_name TEXT,
        record_id INTEGER,
        old_values TEXT,
        new_values TEXT,
        ip_address TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
      )`,
      
      `CREATE TABLE IF NOT EXISTS settings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        key TEXT UNIQUE NOT NULL,
        value TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // AI/ML Tables
      `CREATE TABLE IF NOT EXISTS ai_predictions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        prediction_type TEXT NOT NULL,
        input_data TEXT NOT NULL,
        prediction_result TEXT NOT NULL,
        confidence_score REAL DEFAULT 0,
        actual_result TEXT,
        accuracy REAL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      `CREATE TABLE IF NOT EXISTS sales_forecasts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER,
        forecast_date DATE NOT NULL,
        predicted_quantity INTEGER NOT NULL,
        predicted_revenue REAL NOT NULL,
        confidence_level REAL DEFAULT 0,
        model_version TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products (id)
      )`,

      `CREATE TABLE IF NOT EXISTS customer_insights (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER NOT NULL,
        insight_type TEXT NOT NULL,
        insight_data TEXT NOT NULL,
        score REAL DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers (id)
      )`,

      `CREATE TABLE IF NOT EXISTS ml_models (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        model_name TEXT UNIQUE NOT NULL,
        model_type TEXT NOT NULL,
        model_data TEXT NOT NULL,
        accuracy REAL DEFAULT 0,
        training_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        is_active INTEGER DEFAULT 1
      )`
    ];

    for (const table of tables) {
      try {
        await this.run(table);
        console.log('Table created successfully');
      } catch (error) {
        console.error('Error creating table:', error);
        throw error;
      }
    }

    // Create indexes for better performance
    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)',
      'CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)',
      'CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode)',
      'CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku)',
      'CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id)',
      'CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(sale_date)',
      'CREATE INDEX IF NOT EXISTS idx_sales_customer ON sales(customer_id)',
      'CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id)',
      'CREATE INDEX IF NOT EXISTS idx_sale_items_product_id ON sale_items(product_id)',
      'CREATE INDEX IF NOT EXISTS idx_stock_movements_product ON stock_movements(product_id)',
      'CREATE INDEX IF NOT EXISTS idx_stock_movements_date ON stock_movements(created_at)',
      'CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date)',
      'CREATE INDEX IF NOT EXISTS idx_customers_code ON customers(customer_code)',
      'CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_ai_predictions_type ON ai_predictions(prediction_type)',
      'CREATE INDEX IF NOT EXISTS idx_sales_forecasts_date ON sales_forecasts(forecast_date)',
      'CREATE INDEX IF NOT EXISTS idx_customer_insights_customer ON customer_insights(customer_id)'
    ];

    for (const index of indexes) {
      try {
        await this.run(index);
      } catch (error) {
        console.error('Error creating index:', error);
      }
    }
  }

  private async insertDefaultData(): Promise<void> {
    try {
      // Check if admin user exists
      const adminUser = await this.get('SELECT * FROM users WHERE username = ?', ['admin']);
      
      if (!adminUser) {
        // Create default admin user
        const salt = crypto.randomBytes(32).toString('hex');
        const passwordHash = crypto.pbkdf2Sync('admin123', salt, 10000, 64, 'sha512').toString('hex');
        
        await this.run(
          'INSERT INTO users (username, email, password_hash, salt, role) VALUES (?, ?, ?, ?, ?)',
          ['admin', 'admin@retailpos.com', passwordHash, salt, 'admin']
        );
        console.log('Admin user created');
      }

      // Insert default categories
      const defaultCategories = [
        { name: 'Electronics', description: 'Electronic items and gadgets' },
        { name: 'Clothing', description: 'Apparel and fashion items' },
        { name: 'Food & Beverages', description: 'Food and drink items' },
        { name: 'Home & Garden', description: 'Home improvement and garden items' },
        { name: 'Books & Media', description: 'Books, movies, and media' },
        { name: 'Health & Beauty', description: 'Health and beauty products' },
        { name: 'Sports & Outdoors', description: 'Sports and outdoor equipment' }
      ];

      for (const category of defaultCategories) {
        await this.run(
          'INSERT OR IGNORE INTO categories (name, description) VALUES (?, ?)',
          [category.name, category.description]
        );
      }

      // Insert default suppliers
      const defaultSuppliers = [
        {
          name: 'Tech Distributors Ltd',
          contact_person: 'John Smith',
          email: 'orders@techdist.com',
          phone: '+1234567890',
          address: '123 Tech Street, Silicon Valley',
          gst_number: 'GST123456789'
        },
        {
          name: 'Fashion Wholesale Co',
          contact_person: 'Sarah Johnson',
          email: 'sales@fashionwholesale.com',
          phone: '+1234567891',
          address: '456 Fashion Ave, New York',
          gst_number: 'GST987654321'
        }
      ];

      for (const supplier of defaultSuppliers) {
        await this.run(
          'INSERT OR IGNORE INTO suppliers (name, contact_person, email, phone, address, gst_number) VALUES (?, ?, ?, ?, ?, ?)',
          [supplier.name, supplier.contact_person, supplier.email, supplier.phone, supplier.address, supplier.gst_number]
        );
      }

      // Insert default settings
      const defaultSettings = [
        { key: 'shop_name', value: 'My Retail Store' },
        { key: 'shop_address', value: '123 Main Street, City, State 12345' },
        { key: 'shop_phone', value: '+1234567890' },
        { key: 'shop_email', value: 'info@mystore.com' },
        { key: 'tax_rate', value: '18' },
        { key: 'currency', value: 'USD' },
        { key: 'currency_symbol', value: '$' },
        { key: 'receipt_footer', value: 'Thank you for your business!' },
        { key: 'loyalty_points_rate', value: '1' },
        { key: 'loyalty_redemption_rate', value: '100' },
        { key: 'low_stock_threshold', value: '10' },
        { key: 'invoice_prefix', value: 'INV' },
        { key: 'po_prefix', value: 'PO' },
        { key: 'auto_backup_enabled', value: 'true' },
        { key: 'auto_backup_interval', value: '24' },
        { key: 'low_stock_alerts', value: 'true' },
        { key: 'auto_reorder_enabled', value: 'false' },
        { key: 'auto_reorder_threshold', value: '5' },
        { key: 'ai_enabled', value: 'true' },
        { key: 'ml_predictions_enabled', value: 'true' },
        { key: 'auto_forecasting', value: 'true' }
      ];

      for (const setting of defaultSettings) {
        await this.run(
          'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)',
          [setting.key, setting.value]
        );
      }

      // Insert sample products with enhanced data
      const categoryElectronics = await this.get('SELECT id FROM categories WHERE name = ?', ['Electronics']);
      const categoryClothing = await this.get('SELECT id FROM categories WHERE name = ?', ['Clothing']);
      const categoryFood = await this.get('SELECT id FROM categories WHERE name = ?', ['Food & Beverages']);
      
      const supplierTech = await this.get('SELECT id FROM suppliers WHERE name = ?', ['Tech Distributors Ltd']);
      const supplierFashion = await this.get('SELECT id FROM suppliers WHERE name = ?', ['Fashion Wholesale Co']);

      const sampleProducts = [
        {
          name: 'Wireless Bluetooth Headphones',
          description: 'High-quality wireless headphones with noise cancellation',
          sku: 'WBH001',
          barcode: '1234567890123',
          category_id: categoryElectronics?.id || 1,
          supplier_id: supplierTech?.id || 1,
          selling_price: 99.99,
          cost_price: 60.00,
          mrp: 129.99,
          stock_quantity: 50,
          min_stock_level: 10,
          tax_rate: 18,
          unit_of_measure: 'pcs'
        },
        {
          name: 'Cotton T-Shirt',
          description: 'Premium cotton t-shirt available in multiple colors',
          sku: 'CTS001',
          barcode: '1234567890124',
          category_id: categoryClothing?.id || 2,
          supplier_id: supplierFashion?.id || 2,
          selling_price: 24.99,
          cost_price: 15.00,
          mrp: 34.99,
          stock_quantity: 100,
          min_stock_level: 20,
          tax_rate: 12,
          unit_of_measure: 'pcs'
        },
        {
          name: 'Organic Green Tea',
          description: 'Premium organic green tea leaves',
          sku: 'OGT001',
          barcode: '1234567890125',
          category_id: categoryFood?.id || 3,
          supplier_id: supplierTech?.id || 1,
          selling_price: 15.99,
          cost_price: 8.00,
          mrp: 19.99,
          stock_quantity: 75,
          min_stock_level: 15,
          tax_rate: 5,
          unit_of_measure: 'box'
        }
      ];

      for (const product of sampleProducts) {
        await this.run(
          `INSERT OR IGNORE INTO products 
           (name, description, sku, barcode, category_id, supplier_id, selling_price, cost_price, mrp, 
            stock_quantity, min_stock_level, tax_rate, unit_of_measure) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            product.name, product.description, product.sku, product.barcode, product.category_id,
            product.supplier_id, product.selling_price, product.cost_price, product.mrp,
            product.stock_quantity, product.min_stock_level, product.tax_rate, product.unit_of_measure
          ]
        );
      }

      console.log('Default data inserted successfully');
    } catch (error) {
      console.error('Error inserting default data:', error);
      throw error;
    }
  }

  private async setupAutomation(): Promise<void> {
    try {
      // Setup default automation rules
      const automationRules = [
        {
          name: 'Low Stock Alert',
          type: 'stock_alert',
          conditions: JSON.stringify({
            trigger: 'stock_below_minimum',
            check_interval: 'hourly'
          }),
          actions: JSON.stringify({
            create_notification: true,
            email_alert: false,
            auto_reorder: false
          })
        },
        {
          name: 'Daily Sales Report',
          type: 'report_generation',
          conditions: JSON.stringify({
            trigger: 'daily',
            time: '18:00'
          }),
          actions: JSON.stringify({
            generate_report: 'daily_sales',
            email_report: false,
            save_to_file: true
          })
        },
        {
          name: 'Customer Loyalty Points',
          type: 'loyalty_management',
          conditions: JSON.stringify({
            trigger: 'sale_completed',
            minimum_amount: 10
          }),
          actions: JSON.stringify({
            award_points: true,
            points_rate: 1,
            send_notification: false
          })
        },
        {
          name: 'AI Sales Prediction',
          type: 'ai_prediction',
          conditions: JSON.stringify({
            trigger: 'daily',
            time: '06:00'
          }),
          actions: JSON.stringify({
            generate_forecasts: true,
            update_recommendations: true,
            analyze_trends: true
          })
        }
      ];

      for (const rule of automationRules) {
        await this.run(
          'INSERT OR IGNORE INTO automation_rules (name, type, conditions, actions) VALUES (?, ?, ?, ?)',
          [rule.name, rule.type, rule.conditions, rule.actions]
        );
      }

      console.log('Automation rules setup completed');
    } catch (error) {
      console.error('Error setting up automation:', error);
    }
  }

  // AI/ML Initialization
  private async initializeAI(): Promise<void> {
    try {
      // Initialize default ML models
      const defaultModels = [
        {
          model_name: 'sales_forecasting',
          model_type: 'linear_regression',
          model_data: JSON.stringify({
            coefficients: [1.2, 0.8, 0.5],
            intercept: 10.5,
            features: ['historical_sales', 'seasonality', 'trend']
          }),
          accuracy: 0.85
        },
        {
          model_name: 'customer_segmentation',
          model_type: 'clustering',
          model_data: JSON.stringify({
            clusters: 4,
            centroids: [[100, 5], [500, 15], [1000, 25], [2000, 40]],
            features: ['total_spent', 'visit_frequency']
          }),
          accuracy: 0.78
        },
        {
          model_name: 'demand_prediction',
          model_type: 'time_series',
          model_data: JSON.stringify({
            seasonal_factors: [1.1, 1.0, 0.9, 1.2],
            trend_factor: 1.05,
            base_demand: 100
          }),
          accuracy: 0.82
        }
      ];

      for (const model of defaultModels) {
        await this.run(
          'INSERT OR IGNORE INTO ml_models (model_name, model_type, model_data, accuracy) VALUES (?, ?, ?, ?)',
          [model.model_name, model.model_type, model.model_data, model.accuracy]
        );
      }

      console.log('AI/ML models initialized');
    } catch (error) {
      console.error('Error initializing AI:', error);
    }
  }

  // AI/ML Methods
  async generateSalesForecast(productId?: number, days: number = 30): Promise<any[]> {
    try {
      const model = await this.get('SELECT * FROM ml_models WHERE model_name = ? AND is_active = 1', ['sales_forecasting']);
      if (!model) {
        throw new Error('Sales forecasting model not found');
      }

      const modelData = JSON.parse(model.model_data);
      const forecasts = [];

      // Get historical sales data
      const historicalData = await this.all(`
        SELECT 
          p.id, p.name, p.sku,
          DATE(s.sale_date) as sale_date,
          SUM(si.quantity) as total_quantity,
          SUM(si.total_price) as total_revenue
        FROM sales s
        JOIN sale_items si ON s.id = si.sale_id
        JOIN products p ON si.product_id = p.id
        WHERE s.sale_date >= date('now', '-90 days')
        ${productId ? 'AND p.id = ?' : ''}
        GROUP BY p.id, DATE(s.sale_date)
        ORDER BY p.id, sale_date
      `, productId ? [productId] : []);

      // Simple forecasting algorithm
      const productGroups = this.groupBy(historicalData, 'id');
      
      for (const [prodId, salesData] of Object.entries(productGroups)) {
        const avgDaily = (salesData as any[]).reduce((sum, day) => sum + day.total_quantity, 0) / (salesData as any[]).length;
        const trend = this.calculateTrend(salesData as any[]);
        
        for (let i = 1; i <= days; i++) {
          const forecastDate = new Date();
          forecastDate.setDate(forecastDate.getDate() + i);
          
          const seasonalFactor = this.getSeasonalFactor(forecastDate);
          const predictedQuantity = Math.round(avgDaily * (1 + trend * i / 30) * seasonalFactor);
          const predictedRevenue = predictedQuantity * ((salesData as any[])[0]?.total_revenue / (salesData as any[])[0]?.total_quantity || 0);
          
          forecasts.push({
            product_id: parseInt(prodId),
            product_name: (salesData as any[])[0]?.name,
            forecast_date: forecastDate.toISOString().split('T')[0],
            predicted_quantity: Math.max(0, predictedQuantity),
            predicted_revenue: Math.max(0, predictedRevenue),
            confidence_level: model.accuracy,
            model_version: model.id
          });
        }
      }

      // Store forecasts in database
      for (const forecast of forecasts) {
        await this.run(
          'INSERT OR REPLACE INTO sales_forecasts (product_id, forecast_date, predicted_quantity, predicted_revenue, confidence_level, model_version) VALUES (?, ?, ?, ?, ?, ?)',
          [forecast.product_id, forecast.forecast_date, forecast.predicted_quantity, forecast.predicted_revenue, forecast.confidence_level, forecast.model_version]
        );
      }

      return forecasts;
    } catch (error) {
      console.error('Error generating sales forecast:', error);
      return [];
    }
  }

  async analyzeCustomerBehavior(customerId?: number): Promise<any[]> {
    try {
      const insights = [];
      
      // Get customer purchase patterns
      const customerData = await this.all(`
        SELECT 
          c.id, c.name, c.customer_code,
          COUNT(s.id) as total_orders,
          SUM(s.total_amount) as total_spent,
          AVG(s.total_amount) as avg_order_value,
          MAX(s.sale_date) as last_purchase,
          MIN(s.sale_date) as first_purchase,
          COUNT(DISTINCT si.product_id) as unique_products
        FROM customers c
        LEFT JOIN sales s ON c.id = s.customer_id
        LEFT JOIN sale_items si ON s.id = si.sale_id
        ${customerId ? 'WHERE c.id = ?' : ''}
        GROUP BY c.id
        HAVING total_orders > 0
      `, customerId ? [customerId] : []);

      for (const customer of customerData) {
        // Calculate customer lifetime value
        const daysSinceFirst = Math.floor((new Date().getTime() - new Date(customer.first_purchase).getTime()) / (1000 * 60 * 60 * 24));
        const purchaseFrequency = customer.total_orders / Math.max(daysSinceFirst, 1) * 30; // per month
        const clv = customer.avg_order_value * purchaseFrequency * 12; // annual CLV

        // Determine customer segment
        let segment = 'Bronze';
        if (customer.total_spent > 1000 && purchaseFrequency > 2) segment = 'Gold';
        else if (customer.total_spent > 500 || purchaseFrequency > 1) segment = 'Silver';

        // Calculate churn risk
        const daysSinceLastPurchase = Math.floor((new Date().getTime() - new Date(customer.last_purchase).getTime()) / (1000 * 60 * 60 * 24));
        const churnRisk = Math.min(daysSinceLastPurchase / 90, 1); // 90 days = high risk

        const insight = {
          customer_id: customer.id,
          customer_name: customer.name,
          segment,
          clv: Math.round(clv),
          churn_risk: Math.round(churnRisk * 100),
          purchase_frequency: Math.round(purchaseFrequency * 10) / 10,
          avg_order_value: Math.round(customer.avg_order_value * 100) / 100,
          product_diversity: customer.unique_products,
          recommendations: this.generateCustomerRecommendations(customer, segment, churnRisk)
        };

        insights.push(insight);

        // Store in database
        await this.run(
          'INSERT OR REPLACE INTO customer_insights (customer_id, insight_type, insight_data, score) VALUES (?, ?, ?, ?)',
          [customer.id, 'behavior_analysis', JSON.stringify(insight), clv]
        );
      }

      return insights;
    } catch (error) {
      console.error('Error analyzing customer behavior:', error);
      return [];
    }
  }

  async predictDemand(productId: number, days: number = 7): Promise<any> {
    try {
      // Get historical sales data
      const salesHistory = await this.all(`
        SELECT 
          DATE(s.sale_date) as sale_date,
          SUM(si.quantity) as quantity_sold,
          AVG(si.unit_price) as avg_price
        FROM sales s
        JOIN sale_items si ON s.id = si.sale_id
        WHERE si.product_id = ? AND s.sale_date >= date('now', '-60 days')
        GROUP BY DATE(s.sale_date)
        ORDER BY sale_date
      `, [productId]);

      if (salesHistory.length < 7) {
        return { error: 'Insufficient historical data for prediction' };
      }

      // Simple moving average with trend
      const recentSales = salesHistory.slice(-14).map(d => d.quantity_sold);
      const avgDemand = recentSales.reduce((sum, qty) => sum + qty, 0) / recentSales.length;
      
      // Calculate trend
      const trend = this.calculateTrend(salesHistory);
      
      // Predict demand for next period
      const predictions = [];
      for (let i = 1; i <= days; i++) {
        const forecastDate = new Date();
        forecastDate.setDate(forecastDate.getDate() + i);
        
        const seasonalFactor = this.getSeasonalFactor(forecastDate);
        const predictedDemand = Math.round(avgDemand * (1 + trend * i / 30) * seasonalFactor);
        
        predictions.push({
          date: forecastDate.toISOString().split('T')[0],
          predicted_demand: Math.max(0, predictedDemand),
          confidence: 0.75
        });
      }

      // Store prediction
      await this.run(
        'INSERT INTO ai_predictions (prediction_type, input_data, prediction_result, confidence_score) VALUES (?, ?, ?, ?)',
        ['demand_forecast', JSON.stringify({ product_id: productId, days }), JSON.stringify(predictions), 0.75]
      );

      return {
        product_id: productId,
        predictions,
        historical_avg: Math.round(avgDemand),
        trend_factor: Math.round(trend * 1000) / 1000
      };
    } catch (error) {
      console.error('Error predicting demand:', error);
      return { error: 'Failed to predict demand' };
    }
  }

  async getAIRecommendations(): Promise<any> {
    try {
      const recommendations = {
        inventory: [],
        pricing: [],
        marketing: [],
        operations: []
      };

      // Inventory recommendations
      const lowStockProducts = await this.all(`
        SELECT p.*, c.name as category_name
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.stock_quantity <= p.min_stock_level AND p.is_active = 1
        ORDER BY (p.min_stock_level - p.stock_quantity) DESC
        LIMIT 10
      `);

      for (const product of lowStockProducts) {
        const forecast = await this.predictDemand(product.id, 30);
        const recommendedOrder = forecast.predictions ? 
          forecast.predictions.reduce((sum: number, p: any) => sum + p.predicted_demand, 0) : 
          product.min_stock_level * 2;

        recommendations.inventory.push({
          type: 'reorder',
          product: product.name,
          current_stock: product.stock_quantity,
          recommended_order: recommendedOrder,
          urgency: product.stock_quantity === 0 ? 'critical' : 'high',
          reason: `Stock below minimum level. Predicted demand: ${recommendedOrder} units`
        });
      }

      // Pricing recommendations
      const pricingAnalysis = await this.all(`
        SELECT 
          p.id, p.name, p.selling_price, p.cost_price,
          AVG(si.unit_price) as avg_selling_price,
          SUM(si.quantity) as total_sold,
          (p.selling_price - p.cost_price) / p.cost_price * 100 as margin_percent
        FROM products p
        LEFT JOIN sale_items si ON p.id = si.product_id
        LEFT JOIN sales s ON si.sale_id = s.id
        WHERE s.sale_date >= date('now', '-30 days')
        GROUP BY p.id
        HAVING total_sold > 0
        ORDER BY total_sold DESC
        LIMIT 10
      `);

      for (const product of pricingAnalysis) {
        if (product.margin_percent < 20) {
          recommendations.pricing.push({
            type: 'increase_price',
            product: product.name,
            current_price: product.selling_price,
            recommended_price: product.cost_price * 1.25,
            reason: `Low margin (${Math.round(product.margin_percent)}%). Recommended 25% markup.`
          });
        }
      }

      // Marketing recommendations
      const customerSegments = await this.analyzeCustomerBehavior();
      const highValueCustomers = customerSegments.filter(c => c.segment === 'Gold' && c.churn_risk > 50);
      
      if (highValueCustomers.length > 0) {
        recommendations.marketing.push({
          type: 'retention_campaign',
          target: 'high_value_customers',
          count: highValueCustomers.length,
          reason: 'High-value customers showing churn risk',
          suggested_action: 'Send personalized offers or loyalty rewards'
        });
      }

      return recommendations;
    } catch (error) {
      console.error('Error generating AI recommendations:', error);
      return { error: 'Failed to generate recommendations' };
    }
  }

  // Helper methods for AI/ML
  private groupBy(array: any[], key: string): { [key: string]: any[] } {
    return array.reduce((result, item) => {
      const group = item[key];
      if (!result[group]) result[group] = [];
      result[group].push(item);
      return result;
    }, {});
  }

  private calculateTrend(data: any[]): number {
    if (data.length < 2) return 0;
    
    const n = data.length;
    const sumX = data.reduce((sum, _, i) => sum + i, 0);
    const sumY = data.reduce((sum, item) => sum + (item.total_quantity || item.quantity_sold || 0), 0);
    const sumXY = data.reduce((sum, item, i) => sum + i * (item.total_quantity || item.quantity_sold || 0), 0);
    const sumXX = data.reduce((sum, _, i) => sum + i * i, 0);
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    return slope || 0;
  }

  private getSeasonalFactor(date: Date): number {
    const month = date.getMonth();
    const seasonalFactors = [0.9, 0.9, 1.0, 1.0, 1.1, 1.1, 1.2, 1.2, 1.0, 1.0, 1.3, 1.4]; // Dec is highest
    return seasonalFactors[month] || 1.0;
  }

  private generateCustomerRecommendations(customer: any, segment: string, churnRisk: number): string[] {
    const recommendations = [];
    
    if (churnRisk > 0.7) {
      recommendations.push('Send win-back campaign');
      recommendations.push('Offer personalized discount');
    }
    
    if (segment === 'Gold') {
      recommendations.push('Invite to VIP program');
      recommendations.push('Offer exclusive products');
    }
    
    if (customer.avg_order_value < 50) {
      recommendations.push('Suggest bundle deals');
      recommendations.push('Offer free shipping threshold');
    }
    
    return recommendations;
  }

  // Existing methods continue...
  async executeAutomationRules(): Promise<void> {
    try {
      const rules = await this.all('SELECT * FROM automation_rules WHERE is_active = 1');
      
      for (const rule of rules) {
        const conditions = JSON.parse(rule.conditions);
        const actions = JSON.parse(rule.actions);
        
        switch (rule.type) {
          case 'stock_alert':
            await this.checkLowStockAlerts(actions);
            break;
          case 'report_generation':
            await this.generateAutomaticReports(conditions, actions);
            break;
          case 'loyalty_management':
            // This is handled in the sale process
            break;
          case 'ai_prediction':
            await this.runAIPredictions(actions);
            break;
        }
        
        // Update execution count
        await this.run(
          'UPDATE automation_rules SET last_executed = CURRENT_TIMESTAMP, execution_count = execution_count + 1 WHERE id = ?',
          [rule.id]
        );
      }
    } catch (error) {
      console.error('Error executing automation rules:', error);
    }
  }

  private async runAIPredictions(actions: any): Promise<void> {
    try {
      if (actions.generate_forecasts) {
        await this.generateSalesForecast();
      }
      
      if (actions.analyze_trends) {
        await this.analyzeCustomerBehavior();
      }
      
      if (actions.update_recommendations) {
        const recommendations = await this.getAIRecommendations();
        await this.createNotification({
          title: 'AI Recommendations Updated',
          message: `Generated ${recommendations.inventory?.length || 0} inventory and ${recommendations.pricing?.length || 0} pricing recommendations`,
          type: 'info'
        });
      }
    } catch (error) {
      console.error('Error running AI predictions:', error);
    }
  }

  private async checkLowStockAlerts(actions: any): Promise<void> {
    try {
      const lowStockProducts = await this.all(`
        SELECT p.*, c.name as category_name 
        FROM products p 
        LEFT JOIN categories c ON p.category_id = c.id 
        WHERE p.stock_quantity <= p.min_stock_level AND p.is_active = 1
      `);

      for (const product of lowStockProducts) {
        if (actions.create_notification) {
          await this.createNotification({
            title: 'Low Stock Alert',
            message: `${product.name} (${product.sku}) is running low. Current stock: ${product.stock_quantity}`,
            type: 'warning'
          });
        }
      }
    } catch (error) {
      console.error('Error checking low stock alerts:', error);
    }
  }

  private async generateAutomaticReports(conditions: any, actions: any): Promise<void> {
    try {
      if (actions.generate_report === 'daily_sales') {
        const today = new Date().toISOString().split('T')[0];
        const salesData = await this.getSales({ startDate: today, endDate: today });
        
        // Create notification about daily sales
        const totalSales = salesData.reduce((sum, sale) => sum + sale.total_amount, 0);
        await this.createNotification({
          title: 'Daily Sales Report',
          message: `Today's sales: ${salesData.length} transactions, Total: $${totalSales.toFixed(2)}`,
          type: 'info'
        });
      }
    } catch (error) {
      console.error('Error generating automatic reports:', error);
    }
  }

  async createNotification(notification: any): Promise<void> {
    try {
      await this.run(
        'INSERT INTO notifications (title, message, type, user_id) VALUES (?, ?, ?, ?)',
        [notification.title, notification.message, notification.type, notification.user_id || null]
      );
    } catch (error) {
      console.error('Error creating notification:', error);
    }
  }

  async getNotifications(userId?: number): Promise<any[]> {
    try {
      let sql = 'SELECT * FROM notifications';
      const params: any[] = [];
      
      if (userId) {
        sql += ' WHERE user_id = ? OR user_id IS NULL';
        params.push(userId);
      }
      
      sql += ' ORDER BY created_at DESC LIMIT 50';
      
      return this.all(sql, params);
    } catch (error) {
      console.error('Error getting notifications:', error);
      return [];
    }
  }

  async markNotificationAsRead(id: number): Promise<void> {
    try {
      await this.run('UPDATE notifications SET is_read = 1 WHERE id = ?', [id]);
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }

  // Continue with all other existing methods...
  private run(sql: string, params: any[] = []): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) {
          console.error('SQL Error:', err, 'Query:', sql, 'Params:', params);
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }

  private get(sql: string, params: any[] = []): Promise<any> {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) {
          console.error('SQL Error:', err, 'Query:', sql, 'Params:', params);
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  private all(sql: string, params: any[] = []): Promise<any[]> {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          console.error('SQL Error:', err, 'Query:', sql, 'Params:', params);
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Authentication methods
  async authenticateUser(username: string, password: string): Promise<any> {
    const user = await this.get('SELECT * FROM users WHERE username = ? AND is_active = 1', [username]);
    
    if (!user) {
      return null;
    }

    const passwordHash = crypto.pbkdf2Sync(password, user.salt, 10000, 64, 'sha512').toString('hex');
    
    if (passwordHash === user.password_hash) {
      const { password_hash, salt, ...userWithoutPassword } = user;
      
      // Log the login
      await this.run(
        'INSERT INTO audit_logs (user_id, action, table_name) VALUES (?, ?, ?)',
        [user.id, 'LOGIN', 'users']
      );
      
      return userWithoutPassword;
    }
    
    return null;
  }

  async createUser(userData: any): Promise<any> {
    const salt = crypto.randomBytes(32).toString('hex');
    const passwordHash = crypto.pbkdf2Sync(userData.password, salt, 10000, 64, 'sha512').toString('hex');
    
    await this.run(
      'INSERT INTO users (username, email, password_hash, salt, role) VALUES (?, ?, ?, ?, ?)',
      [userData.username, userData.email, passwordHash, salt, userData.role || 'cashier']
    );
    
    return this.get('SELECT id, username, email, role, created_at FROM users WHERE username = ?', [userData.username]);
  }

  async getUsers(): Promise<any[]> {
    return this.all('SELECT id, username, email, role, is_active, created_at FROM users ORDER BY created_at DESC');
  }

  async updateUser(id: number, userData: any): Promise<any> {
    let sql = 'UPDATE users SET username = ?, email = ?, role = ?, updated_at = CURRENT_TIMESTAMP';
    let params = [userData.username, userData.email, userData.role];
    
    if (userData.password) {
      const salt = crypto.randomBytes(32).toString('hex');
      const passwordHash = crypto.pbkdf2Sync(userData.password, salt, 10000, 64, 'sha512').toString('hex');
      sql += ', password_hash = ?, salt = ?';
      params.push(passwordHash, salt);
    }
    
    sql += ' WHERE id = ?';
    params.push(id);
    
    await this.run(sql, params);
    return this.get('SELECT id, username, email, role, is_active, created_at FROM users WHERE id = ?', [id]);
  }

  async deleteUser(id: number): Promise<boolean> {
    await this.run('UPDATE users SET is_active = 0 WHERE id = ?', [id]);
    return true;
  }

  // Enhanced Product operations
  async getProducts(): Promise<any[]> {
    return this.all(`
      SELECT p.*, c.name as category_name, s.name as supplier_name 
      FROM products p 
      LEFT JOIN categories c ON p.category_id = c.id 
      LEFT JOIN suppliers s ON p.supplier_id = s.id 
      WHERE p.is_active = 1 
      ORDER BY p.name ASC
    `);
  }

  async addProduct(product: any): Promise<any> {
    await this.run(
      `INSERT INTO products 
       (name, description, sku, barcode, category_id, supplier_id, selling_price, cost_price, mrp,
        stock_quantity, min_stock_level, max_stock_level, tax_rate, discount_rate, unit_of_measure, location) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        product.name, product.description, product.sku, product.barcode, product.category_id,
        product.supplier_id, product.selling_price, product.cost_price, product.mrp,
        product.stock_quantity, product.min_stock_level, product.max_stock_level,
        product.tax_rate, product.discount_rate, product.unit_of_measure, product.location
      ]
    );
    
    return this.get('SELECT * FROM products WHERE sku = ?', [product.sku]);
  }

  async updateProduct(id: number, product: any): Promise<any> {
    await this.run(
      `UPDATE products 
       SET name = ?, description = ?, sku = ?, barcode = ?, category_id = ?, supplier_id = ?,
           selling_price = ?, cost_price = ?, mrp = ?, stock_quantity = ?, min_stock_level = ?,
           max_stock_level = ?, tax_rate = ?, discount_rate = ?, unit_of_measure = ?, location = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        product.name, product.description, product.sku, product.barcode, product.category_id,
        product.supplier_id, product.selling_price, product.cost_price, product.mrp,
        product.stock_quantity, product.min_stock_level, product.max_stock_level,
        product.tax_rate, product.discount_rate, product.unit_of_measure, product.location, id
      ]
    );
    
    return this.get('SELECT * FROM products WHERE id = ?', [id]);
  }

  async deleteProduct(id: number): Promise<boolean> {
    await this.run('UPDATE products SET is_active = 0 WHERE id = ?', [id]);
    return true;
  }

  // Category operations
  async getCategories(): Promise<any[]> {
    return this.all('SELECT * FROM categories WHERE is_active = 1 ORDER BY name ASC');
  }

  async addCategory(category: any): Promise<any> {
    await this.run(
      'INSERT INTO categories (name, description, parent_id) VALUES (?, ?, ?)',
      [category.name, category.description, category.parent_id]
    );
    
    return this.get('SELECT * FROM categories WHERE name = ?', [category.name]);
  }

  // Supplier operations
  async getSuppliers(): Promise<any[]> {
    return this.all('SELECT * FROM suppliers WHERE is_active = 1 ORDER BY name ASC');
  }

  async addSupplier(supplier: any): Promise<any> {
    await this.run(
      'INSERT INTO suppliers (name, contact_person, email, phone, address, gst_number, payment_terms) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [supplier.name, supplier.contact_person, supplier.email, supplier.phone, supplier.address, supplier.gst_number, supplier.payment_terms]
    );
    
    return this.get('SELECT * FROM suppliers WHERE email = ?', [supplier.email]);
  }

  // Enhanced Customer operations
  async getCustomers(): Promise<any[]> {
    return this.all('SELECT * FROM customers WHERE is_active = 1 ORDER BY name ASC');
  }

  async addCustomer(customer: any): Promise<any> {
    // Generate customer code if not provided
    const customerCode = customer.customer_code || `CUST${Date.now()}`;
    
    await this.run(
      `INSERT INTO customers 
       (customer_code, name, email, phone, address, city, state, pincode, gst_number, 
        credit_limit, customer_type, discount_percentage) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        customerCode, customer.name, customer.email, customer.phone, customer.address,
        customer.city, customer.state, customer.pincode, customer.gst_number,
        customer.credit_limit || 0, customer.customer_type || 'retail', customer.discount_percentage || 0
      ]
    );
    
    return this.get('SELECT * FROM customers WHERE customer_code = ?', [customerCode]);
  }

  async updateCustomer(id: number, customer: any): Promise<any> {
    await this.run(
      `UPDATE customers 
       SET name = ?, email = ?, phone = ?, address = ?, city = ?, state = ?, pincode = ?,
           gst_number = ?, credit_limit = ?, customer_type = ?, discount_percentage = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        customer.name, customer.email, customer.phone, customer.address, customer.city,
        customer.state, customer.pincode, customer.gst_number, customer.credit_limit,
        customer.customer_type, customer.discount_percentage, id
      ]
    );
    
    return this.get('SELECT * FROM customers WHERE id = ?', [id]);
  }

  // Enhanced Sales operations
  async getSales(filters?: any): Promise<any[]> {
    let sql = `
      SELECT s.*, c.name as customer_name, c.customer_code, u.username as cashier_name
      FROM sales s 
      LEFT JOIN customers c ON s.customer_id = c.id
      LEFT JOIN users u ON s.user_id = u.id
    `;
    
    const params: any[] = [];
    const conditions = [];
    
    if (filters) {
      if (filters.startDate) {
        conditions.push('s.sale_date >= ?');
        params.push(filters.startDate);
      }
      
      if (filters.endDate) {
        conditions.push('s.sale_date <= ?');
        params.push(filters.endDate);
      }
      
      if (filters.customer_id) {
        conditions.push('s.customer_id = ?');
        params.push(filters.customer_id);
      }
      
      if (filters.payment_status) {
        conditions.push('s.payment_status = ?');
        params.push(filters.payment_status);
      }
    }
    
    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }
    
    sql += ' ORDER BY s.created_at DESC';
    
    return this.all(sql, params);
  }

  async addSale(sale: any): Promise<any> {
    // Generate invoice number
    const settings = await this.getSettings();
    const prefix = settings.invoice_prefix || 'INV';
    const invoiceNumber = `${prefix}${Date.now()}`;
    
    const saleId = await new Promise<number>((resolve, reject) => {
      this.db.run(
        `INSERT INTO sales 
         (invoice_number, customer_id, user_id, subtotal, tax_amount, discount_amount, total_amount,
          paid_amount, balance_amount, payment_method, payment_status, notes) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          invoiceNumber, sale.customer_id, sale.user_id, sale.subtotal, sale.tax_amount,
          sale.discount_amount, sale.total_amount, sale.paid_amount, sale.balance_amount,
          sale.payment_method, sale.payment_status, sale.notes
        ],
        function(err) {
          if (err) {
            reject(err);
          } else {
            resolve(this.lastID);
          }
        }
      );
    });

    // Add sale items with profit calculation
    for (const item of sale.items) {
      const profitAmount = (item.unit_price - item.cost_price) * item.quantity - item.discount_amount;
      
      await this.run(
        `INSERT INTO sale_items 
         (sale_id, product_id, quantity, unit_price, cost_price, discount_amount, tax_amount, total_price, profit_amount) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          saleId, item.product_id, item.quantity, item.unit_price, item.cost_price,
          item.discount_amount, item.tax_amount, item.total_price, profitAmount
        ]
      );
      
      // Update product stock
      await this.run(
        'UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?',
        [item.quantity, item.product_id]
      );

      // Record stock movement
      await this.run(
        `INSERT INTO stock_movements 
         (product_id, movement_type, quantity, reference_type, reference_id, cost_price, user_id) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [item.product_id, 'out', item.quantity, 'sale', saleId, item.cost_price, sale.user_id]
      );
    }

    // Update customer loyalty points if applicable
    if (sale.customer_id && sale.total_amount > 0) {
      const loyaltyRate = parseFloat(settings.loyalty_points_rate || '1');
      const pointsEarned = Math.floor(sale.total_amount * loyaltyRate);
      
      if (pointsEarned > 0) {
        // Update customer loyalty points
        await this.run(
          'UPDATE customers SET loyalty_points = loyalty_points + ? WHERE id = ?',
          [pointsEarned, sale.customer_id]
        );
      }
    }

    // Execute automation rules for sale completion
    setTimeout(() => this.executeAutomationRules(), 1000);

    return this.get('SELECT * FROM sales WHERE id = ?', [saleId]);
  }

  // Expense operations
  async getExpenses(filters?: any): Promise<any[]> {
    let sql = 'SELECT e.*, u.username as user_name FROM expenses e LEFT JOIN users u ON e.user_id = u.id';
    const params: any[] = [];
    const conditions = [];
    
    if (filters) {
      if (filters.startDate) {
        conditions.push('e.expense_date >= ?');
        params.push(filters.startDate);
      }
      
      if (filters.endDate) {
        conditions.push('e.expense_date <= ?');
        params.push(filters.endDate);
      }
      
      if (filters.category) {
        conditions.push('e.category = ?');
        params.push(filters.category);
      }
    }
    
    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }
    
    sql += ' ORDER BY e.expense_date DESC';
    
    return this.all(sql, params);
  }

  async addExpense(expense: any): Promise<any> {
    await this.run(
      `INSERT INTO expenses 
       (category, description, amount, expense_date, payment_method, receipt_number, vendor, user_id) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        expense.category, expense.description, expense.amount, expense.expense_date,
        expense.payment_method, expense.receipt_number, expense.vendor, expense.user_id
      ]
    );
    
    return this.get('SELECT * FROM expenses WHERE id = last_insert_rowid()');
  }

  // Profit & Loss Report
  async getProfitLossReport(startDate: string, endDate: string): Promise<any> {
    // Get sales data
    const salesData = await this.all(`
      SELECT 
        SUM(si.total_price) as total_revenue,
        SUM(si.profit_amount) as total_profit,
        SUM(si.cost_price * si.quantity) as total_cogs,
        COUNT(DISTINCT s.id) as total_transactions
      FROM sales s
      JOIN sale_items si ON s.id = si.sale_id
      WHERE s.sale_date BETWEEN ? AND ?
    `, [startDate, endDate]);

    // Get expenses data
    const expensesData = await this.all(`
      SELECT 
        SUM(amount) as total_expenses,
        category,
        SUM(amount) as category_total
      FROM expenses 
      WHERE expense_date BETWEEN ? AND ?
      GROUP BY category
    `, [startDate, endDate]);

    const totalExpenses = await this.get(`
      SELECT SUM(amount) as total FROM expenses WHERE expense_date BETWEEN ? AND ?
    `, [startDate, endDate]);

    // Calculate profit/loss
    const revenue = salesData[0]?.total_revenue || 0;
    const cogs = salesData[0]?.total_cogs || 0;
    const expenses = totalExpenses?.total || 0;
    const grossProfit = revenue - cogs;
    const netProfit = grossProfit - expenses;

    return {
      revenue,
      cogs,
      grossProfit,
      expenses,
      netProfit,
      grossProfitMargin: revenue > 0 ? (grossProfit / revenue) * 100 : 0,
      netProfitMargin: revenue > 0 ? (netProfit / revenue) * 100 : 0,
      totalTransactions: salesData[0]?.total_transactions || 0,
      expensesByCategory: expensesData
    };
  }

  // Advanced Analytics
  async getAdvancedAnalytics(startDate: string, endDate: string): Promise<any> {
    // Top selling products
    const topProducts = await this.all(`
      SELECT 
        p.name, p.sku,
        SUM(si.quantity) as total_quantity,
        SUM(si.total_price) as total_revenue,
        SUM(si.profit_amount) as total_profit
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      JOIN sales s ON si.sale_id = s.id
      WHERE s.sale_date BETWEEN ? AND ?
      GROUP BY p.id
      ORDER BY total_quantity DESC
      LIMIT 10
    `, [startDate, endDate]);

    // Sales by category
    const salesByCategory = await this.all(`
      SELECT 
        c.name as category_name,
        SUM(si.total_price) as total_revenue,
        SUM(si.quantity) as total_quantity
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      JOIN categories c ON p.category_id = c.id
      JOIN sales s ON si.sale_id = s.id
      WHERE s.sale_date BETWEEN ? AND ?
      GROUP BY c.id
      ORDER BY total_revenue DESC
    `, [startDate, endDate]);

    // Customer analysis
    const topCustomers = await this.all(`
      SELECT 
        c.name, c.customer_code,
        COUNT(s.id) as total_orders,
        SUM(s.total_amount) as total_spent,
        AVG(s.total_amount) as avg_order_value
      FROM sales s
      JOIN customers c ON s.customer_id = c.id
      WHERE s.sale_date BETWEEN ? AND ?
      GROUP BY c.id
      ORDER BY total_spent DESC
      LIMIT 10
    `, [startDate, endDate]);

    // Hourly sales pattern
    const hourlySales = await this.all(`
      SELECT 
        strftime('%H', s.created_at) as hour,
        COUNT(s.id) as transaction_count,
        SUM(s.total_amount) as total_amount
      FROM sales s
      WHERE s.sale_date BETWEEN ? AND ?
      GROUP BY hour
      ORDER BY hour
    `, [startDate, endDate]);

    return {
      topProducts,
      salesByCategory,
      topCustomers,
      hourlySales
    };
  }

  // Stock valuation
  async getStockValuation(): Promise<any> {
    const stockData = await this.all(`
      SELECT 
        p.name, p.sku, p.stock_quantity, p.cost_price, p.selling_price,
        (p.stock_quantity * p.cost_price) as cost_value,
        (p.stock_quantity * p.selling_price) as selling_value,
        c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.is_active = 1 AND p.stock_quantity > 0
      ORDER BY cost_value DESC
    `);

    const totalCostValue = stockData.reduce((sum, item) => sum + item.cost_value, 0);
    const totalSellingValue = stockData.reduce((sum, item) => sum + item.selling_value, 0);
    const potentialProfit = totalSellingValue - totalCostValue;

    return {
      stockData,
      totalCostValue,
      totalSellingValue,
      potentialProfit,
      profitMargin: totalCostValue > 0 ? (potentialProfit / totalCostValue) * 100 : 0
    };
  }

  // Settings operations
  async getSettings(): Promise<any> {
    const settings = await this.all('SELECT key, value FROM settings');
    return settings.reduce((acc, setting) => {
      acc[setting.key] = setting.value;
      return acc;
    }, {});
  }

  async updateSettings(settings: any): Promise<any> {
    for (const [key, value] of Object.entries(settings)) {
      await this.run(
        'INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)',
        [key, value]
      );
    }
    return this.getSettings();
  }

  async close(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.db) {
        this.db.close((err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        });
      } else {
        resolve();
      }
    });
  }

  async backup(filePath: string): Promise<boolean> {
    try {
      const data = fs.readFileSync(this.dbPath);
      fs.writeFileSync(filePath, data);
      return true;
    } catch (error) {
      console.error('Backup failed:', error);
      return false;
    }
  }
}