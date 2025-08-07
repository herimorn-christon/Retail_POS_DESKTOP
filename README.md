# RetailPOS - Complete POS & Inventory Management System

A comprehensive, offline-capable Point of Sale and Inventory Management System built with Electron, React, TypeScript, and SQLite.

## Features

### Core Functionality
- **Complete POS System**: Process sales with barcode scanning, customer management, and multiple payment methods
- **Advanced Inventory Management**: Track stock levels, manage products, categories, and suppliers
- **Customer Management**: Store customer information, purchase history, and GST details
- **Sales Analytics**: Comprehensive reporting with sales trends, tax reports, and business insights
- **Offline Operation**: Fully functional without internet connection using SQLite database

### Technical Features
- **Modern UI**: Clean, responsive design with Tailwind CSS and Lucide React icons
- **Desktop Application**: Built with Electron for cross-platform compatibility
- **Database**: SQLite for reliable local data storage
- **TypeScript**: Type-safe development with full TypeScript support
- **Real-time Updates**: Live inventory tracking and stock alerts

## Installation

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn package manager

### Development Setup
1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

### Building for Production
```bash
# Build for current platform
npm run package

# Build for specific platforms
npm run package:win    # Windows
npm run package:mac    # macOS
npm run package:linux  # Linux
```

## Project Structure

```
├── electron/              # Electron main process
│   ├── main.ts            # Application entry point
│   ├── preload.ts         # Preload script for security
│   ├── database/          # Database service and schema
│   └── ipc/               # IPC handlers
├── src/                   # React application
│   ├── components/        # Reusable UI components
│   ├── pages/             # Application pages
│   └── types/             # TypeScript type definitions
├── assets/                # Application assets
└── dist/                  # Built application
```

## Usage

### Getting Started
1. Launch the application
2. Configure your shop settings in the Settings page
3. Add products to your inventory
4. Start processing sales through the POS interface

### Key Features
- **Dashboard**: Overview of daily sales, inventory status, and alerts
- **POS**: Process sales with barcode scanning and customer selection
- **Inventory**: Manage products, track stock levels, and set reorder points
- **Sales**: View sales history and transaction details
- **Customers**: Manage customer database and purchase history
- **Reports**: Generate sales, inventory, and tax reports
- **Settings**: Configure shop details, receipt formatting, and system preferences

## Database Schema

The application uses SQLite with the following main tables:
- `products`: Product information and inventory
- `customers`: Customer data and contact information
- `sales`: Sales transactions
- `sale_items`: Individual items in each sale
- `settings`: Application configuration

## Security Features

- **Isolated Context**: Secure communication between renderer and main process
- **Data Validation**: Input validation and sanitization
- **Local Storage**: All data stored locally for privacy
- **Backup Support**: Database backup and restore functionality

## Monetization Model

- **One-time License**: $199 per installation
- **Add-on Features**:
  - Barcode printing module
  - Advanced reporting suite
  - Cloud backup integration
  - Multi-store management

## Support

For technical support or feature requests, please contact support or create an issue in the repository.

## License

This software is licensed for commercial use. See LICENSE file for details.

---

**RetailPOS** - Professional Point of Sale and Inventory Management for Small Businesses