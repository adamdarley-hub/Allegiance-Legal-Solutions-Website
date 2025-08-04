import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize empty products file if it doesn't exist
if (!fs.existsSync(PRODUCTS_FILE)) {
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify([]));
}

interface Product {
  id: string;
  name: string;
  description?: string;
  category: string;
  price: number;
  currency: string;
  isDefault: boolean;
  isActive: boolean;
  jobTypes: string[];
  taxable: boolean;
  trackInventory: boolean;
  quantity?: number;
  minimumQuantity?: number;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

export const getLocalProducts = (req: Request, res: Response) => {
  try {
    const products = JSON.parse(fs.readFileSync(PRODUCTS_FILE, 'utf8'));
    res.json({ success: true, products });
  } catch (error) {
    console.error('Error reading products:', error);
    res.json({ success: true, products: [] });
  }
};

export const createLocalProduct = (req: Request, res: Response) => {
  try {
    const products = JSON.parse(fs.readFileSync(PRODUCTS_FILE, 'utf8'));
    const newProduct: Product = {
      id: `product_${Date.now()}`,
      ...req.body,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    products.push(newProduct);
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2));
    
    res.json({ success: true, product: newProduct });
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({ success: false, error: 'Failed to create product' });
  }
};

export const updateLocalProduct = (req: Request, res: Response) => {
  try {
    const { productId } = req.params;
    const products = JSON.parse(fs.readFileSync(PRODUCTS_FILE, 'utf8'));
    const index = products.findIndex((p: Product) => p.id === productId);
    
    if (index === -1) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }
    
    products[index] = {
      ...products[index],
      ...req.body,
      updatedAt: new Date().toISOString(),
    };
    
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2));
    res.json({ success: true, product: products[index] });
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({ success: false, error: 'Failed to update product' });
  }
};

export const deleteLocalProduct = (req: Request, res: Response) => {
  try {
    const { productId } = req.params;
    const products = JSON.parse(fs.readFileSync(PRODUCTS_FILE, 'utf8'));
    const filteredProducts = products.filter((p: Product) => p.id !== productId);
    
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(filteredProducts, null, 2));
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ success: false, error: 'Failed to delete product' });
  }
};
