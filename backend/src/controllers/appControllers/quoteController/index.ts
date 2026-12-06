const mongoose = require('mongoose');
const createCRUDController = require('@/controllers/middlewaresControllers/createCRUDController');

const ProductModel = mongoose.model('Product');
const InvoiceModel = mongoose.model('Invoice');
const SettingModel = mongoose.model('Setting');

const { calculate } = require('@/helpers');
const { increaseBySettingKey } = require('@/middlewares/settings');
const stockService = require('@/services/stockService');
const schema = require('./schemaValidate');
const summary = require('./summary');

import type { Request, Response } from 'express';
import type { AuthenticatedRequest } from '@/types/common';

const resolveProductRef = (item: { product?: { _id: string } | string }) => {
  const ref = item.product;
  return typeof ref === 'object' && ref ? ref._id : ref;
};

// Helper: resolve products in items, auto-fill name/price, and snapshot.
// Quotes are proposals and do NOT affect product stock. Stock is only moved
// when a quote is converted into a confirmed invoice.
const processItems = async (
  items: Array<{
    product?: { _id: string } | string;
    quantity?: number;
    itemName?: string;
    price?: number;
    description?: string;
  }>
) => {
  let subTotal = 0;
  const processedItems = [];

  for (const item of items) {
    const quantity = item.quantity || 1;
    let itemName = item.itemName || '';
    let price = item.price || 0;
    let productSnapshot = null;
    let productId = null;

    const productRef = resolveProductRef(item);
    if (productRef) {
      const product = await ProductModel.findOne({ _id: productRef, removed: false }).exec();
      if (product) {
        productId = product._id;
        itemName = itemName || product.name;
        price = item.price !== undefined && item.price !== null ? item.price : product.price;
        productSnapshot = { name: product.name, price: product.price };
      }
    }

    const itemTotal = calculate.multiply(quantity, price);

    processedItems.push({
      product: productId,
      productSnapshot,
      itemName,
      description: item.description || '',
      quantity,
      price,
      total: itemTotal,
    });

    subTotal = calculate.add(subTotal, itemTotal);
  }

  return { processedItems, subTotal };
};

function modelController() {
  const Model = mongoose.model('Quote');
  const methods = createCRUDController('Quote');

  methods.create = async (req: Request, res: Response) => {
    let body = req.body;

    const { error, value } = schema.validate(body);
    if (error) {
      const { details } = error;
      return res.status(400).json({
        success: false,
        result: null,
        message: details[0]?.message,
      });
    }

    const { items = [], taxRate = 0, discount = 0 } = value;

    if (items.length === 0) {
      return res.status(400).json({
        success: false,
        result: null,
        message: 'Items cannot be empty',
      });
    }

    let { processedItems, subTotal } = await processItems(items);

    const taxTotal = calculate.multiply(subTotal, taxRate / 100);
    const total = calculate.add(subTotal, taxTotal);

    body['subTotal'] = subTotal;
    body['taxTotal'] = taxTotal;
    body['total'] = total;
    body['items'] = processedItems;

    let paymentStatus = calculate.sub(total, discount) === 0 ? 'paid' : 'unpaid';
    body['paymentStatus'] = paymentStatus;
    body['createdBy'] = (req as AuthenticatedRequest).admin?._id;

    const result = await new Model(body).save();
    const fileId = 'quote-' + result._id + '.pdf';
    await Model.findOneAndUpdate(
      { _id: result._id },
      { pdf: fileId },
      { new: true }
    ).exec();

    // Quotes are proposals: they do not deduct product stock.
    // Stock is moved when the quote is converted to a confirmed invoice.

    increaseBySettingKey({ settingKey: 'last_quote_number' });

    return res.status(200).json({
      success: true,
      result,
      message: 'Quote created successfully',
    });
  };

  methods.update = async (req: Request, res: Response) => {
    let body = req.body;

    const { error, value } = schema.validate(body);
    if (error) {
      const { details } = error;
      return res.status(400).json({
        success: false,
        result: null,
        message: details[0]?.message,
      });
    }

    const previousQuote = await Model.findOne({ _id: req.params.id, removed: false });
    if (!previousQuote) {
      return res.status(404).json({
        success: false,
        result: null,
        message: 'No document found ',
      });
    }

    const { items = [], taxRate = 0, discount = 0 } = req.body;
    if (items.length === 0) {
      return res.status(400).json({
        success: false,
        result: null,
        message: 'Items cannot be empty',
      });
    }

    let { processedItems, subTotal } = await processItems(items);

    const taxTotal = calculate.multiply(subTotal, taxRate / 100);
    const total = calculate.add(subTotal, taxTotal);

    body['subTotal'] = subTotal;
    body['taxTotal'] = taxTotal;
    body['total'] = total;
    body['items'] = processedItems;
    body['pdf'] = 'quote-' + req.params.id + '.pdf';
    if (body.hasOwnProperty('currency')) {
      delete body.currency;
    }

    let paymentStatus =
      calculate.sub(total, discount) === 0 ? 'paid' : 'unpaid';
    body['paymentStatus'] = paymentStatus;

    const result = await Model.findOneAndUpdate(
      { _id: req.params.id, removed: false },
      body,
      { new: true }
    ).exec();

    // Quotes are proposals: they do not deduct or restore product stock.
    // Stock is moved when the quote is converted to a confirmed invoice.

    return res.status(200).json({
      success: true,
      result,
      message: 'Quote updated successfully',
    });
  };

  methods.delete = async (req: Request, res: Response) => {
    const deletedQuote = await Model.findOneAndUpdate(
      { _id: req.params.id, removed: false },
      { $set: { removed: true } }
    ).exec();

    if (!deletedQuote) {
      return res.status(404).json({
        success: false,
        result: null,
        message: 'Quote not found',
      });
    }

    // Restore stock
    // Quotes are proposals: they never affected product stock, so nothing to restore.

    return res.status(200).json({
      success: true,
      result: deletedQuote,
      message: 'Quote deleted successfully',
    });
  };

  methods.mail = async (req: Request, res: Response) => {
    return res.status(200).json({
      success: false,
      result: null,
      message: 'Please Upgrade to Premium Version for Email Feature',
    });
  };

  methods.summary = async (req: Request, res: Response) => {
    return summary(Model, req, res);
  };

  methods.convert = async (req: Request, res: Response) => {
    const quote = await Model.findOne({ _id: req.params.id, removed: false }).exec();
    if (!quote) {
      return res.status(404).json({
        success: false,
        result: null,
        message: 'Quote not found',
      });
    }

    const existingConverted = await InvoiceModel.findOne({
      removed: false,
      'converted.quote': quote._id,
    }).exec();
    if (existingConverted) {
      return res.status(200).json({
        success: true,
        result: existingConverted,
        message: 'Quote was already converted to an invoice',
      });
    }

    const lastNumSetting = await SettingModel.findOne({
      settingKey: 'last_invoice_number',
      removed: false,
    }).exec();
    const nextNumber = (Number(lastNumSetting?.settingValue) || 0) + 1;

    const now = new Date();
    const dueDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const adminId = (req as AuthenticatedRequest).admin?._id || quote.createdBy;

    const invoiceItems = (quote.items || []).map((item: any) => ({
      product: item.product?._id || item.product || null,
      productSnapshot: item.productSnapshot || null,
      itemName: item.itemName,
      description: item.description || '',
      quantity: item.quantity || 1,
      price: item.price || 0,
      total: item.total || 0,
    }));

    for (const item of invoiceItems) {
      if (item.product && item.quantity) {
        const productCheck = await ProductModel.findOne({ _id: item.product, removed: false }).exec();
        if (productCheck && productCheck.trackStock) {
          const available = (productCheck.stockQuantity || 0) - (productCheck.reservedQuantity || 0);
          if (available < item.quantity && !productCheck.allowBackorder) {
            return res.status(400).json({
              success: false,
              result: null,
              message: `Insufficient stock for "${item.itemName}". Available: ${available}, Requested: ${item.quantity}`,
            });
          }
        }
      }
    }

    const invoice = await new InvoiceModel({
      createdBy: adminId,
      number: nextNumber,
      year: now.getFullYear(),
      date: now,
      expiredDate: dueDate,
      client: quote.client?._id || quote.client,
      converted: {
        from: 'quote',
        quote: quote._id,
      },
      items: invoiceItems,
      taxRate: quote.taxRate || 0,
      subTotal: quote.subTotal || 0,
      taxTotal: quote.taxTotal || 0,
      total: quote.total || 0,
      currency: quote.currency || 'USD',
      discount: quote.discount || 0,
      status: 'pending',
      paymentStatus: calculate.sub(quote.total || 0, quote.discount || 0) === 0 ? 'paid' : 'unpaid',
      notes: quote.notes || `Converted from Quote #${quote.number}`,
    }).save();

    await InvoiceModel.findOneAndUpdate(
      { _id: invoice._id },
      { pdf: `invoice-${invoice._id}.pdf` },
      { new: true }
    ).exec();

    for (const item of invoiceItems) {
      if (item.product && item.quantity) {
        await stockService.deductStock({
          productId: item.product,
          quantity: item.quantity,
          reference: invoice._id.toString(),
          referenceModel: 'Invoice',
          notes: `Converted from quote #${quote.number} -> invoice #${nextNumber}`,
          createdBy: adminId,
        });
      }
    }

    if (quote.status !== 'accepted') {
      await Model.findOneAndUpdate({ _id: quote._id }, { $set: { status: 'accepted' } }).exec();
    }

    increaseBySettingKey({ settingKey: 'last_invoice_number' });

    return res.status(200).json({
      success: true,
      result: invoice,
      message: 'Quote converted to invoice successfully',
    });
  };

  return methods;
}

module.exports = modelController();

export {};
