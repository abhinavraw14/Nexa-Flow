const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env.local') });

const mongoose = require('mongoose');
require('../registerAliases');

const Admin = require('../models/coreModels/Admin');
const Setting = require('../models/coreModels/Setting');
const Client = require('../models/appModels/Client');
const Lead = require('../models/appModels/Lead');
const ProductCategory = require('../models/appModels/ProductCategory');
const Product = require('../models/appModels/Product');
const Taxes = require('../models/appModels/Taxes');
const PaymentMode = require('../models/appModels/PaymentMode');
const Quote = require('../models/appModels/Quote');
const Invoice = require('../models/appModels/Invoice');
const Payment = require('../models/appModels/Payment');

const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);
const daysFromNow = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

async function seedDemoData() {
  if (!process.env.DATABASE) {
    console.error('DATABASE env variable is required.');
    process.exit(1);
  }

  await mongoose.connect(String(process.env.DATABASE), { serverSelectionTimeoutMS: 10000 });

  const admin = await Admin.findOne({ removed: false }).exec();
  if (!admin) {
    console.error('Run npm run setup first to create the owner admin account.');
    await mongoose.disconnect();
    process.exit(1);
  }

  const existingClients = await Client.countDocuments({ removed: false });
  if (existingClients > 0) {
    console.log('Demo data already present (clients > 0). Skipping seed.');
    await mongoose.disconnect();
    process.exit(0);
  }

  // Update company name & currency defaults cleanly
  await Setting.updateOne(
    { settingKey: 'company_name' },
    { $set: { settingValue: 'NexaFlow Operations Ltd.' } }
  ).exec();
  await Setting.updateOne(
    { settingKey: 'default_currency_code' },
    { $set: { settingValue: 'USD' } }
  ).exec();
  await Setting.updateOne(
    { settingKey: 'currency_symbol' },
    { $set: { settingValue: '$' } }
  ).exec();

  // Categories
  const [catHw, catSw] = await ProductCategory.insertMany([
    { name: 'Hardware & Infrastructure', description: 'Edge servers, POS terminals, and networking gear', createdBy: admin._id },
    { name: 'Software & Advisory', description: 'Annual SaaS licenses and ERP implementation packs', createdBy: admin._id },
  ]);

  // Taxes & Payment Modes
  await Taxes.insertMany([
    { taxName: 'Standard Tax', taxValue: 10, isDefault: true, enabled: true },
    { taxName: 'Zero Rated', taxValue: 0, isDefault: false, enabled: true },
  ]);

  const [pmBank, pmCard] = await PaymentMode.insertMany([
    { name: 'Bank Wire / ACH', description: 'Corporate wire or ACH settlement', isDefault: true, enabled: true },
    { name: 'Corporate Card', description: 'Visa / Mastercard / Amex', isDefault: false, enabled: true },
    { name: 'Stripe Settlement', description: 'Automated gateway settlement', isDefault: false, enabled: true },
  ]);

  // Products (includes healthy + low-stock + out-of-stock SKUs)
  const products = await Product.insertMany([
    {
      name: 'NexaCore Edge Gateway X4',
      sku: 'NX-GW-400',
      category: catHw._id,
      price: 1250,
      costPrice: 780,
      stockQuantity: 34,
      reservedQuantity: 4,
      minStock: 10,
      unit: 'pcs',
      trackStock: true,
      createdBy: admin._id,
    },
    {
      name: 'Enterprise Cloud Seat (Annual)',
      sku: 'NX-CLD-01',
      category: catSw._id,
      price: 480,
      costPrice: 90,
      stockQuantity: 120,
      reservedQuantity: 10,
      minStock: 20,
      unit: 'lic',
      trackStock: true,
      createdBy: admin._id,
    },
    {
      name: 'Smart Warehouse Scanner Pro',
      sku: 'NX-SCN-22',
      category: catHw._id,
      price: 390,
      costPrice: 210,
      stockQuantity: 5,
      reservedQuantity: 1,
      minStock: 12,
      unit: 'pcs',
      trackStock: true,
      createdBy: admin._id,
    },
    {
      name: 'Thermal Receipt Printer T80',
      sku: 'NX-PRT-80',
      category: catHw._id,
      price: 220,
      costPrice: 115,
      stockQuantity: 0,
      reservedQuantity: 0,
      minStock: 8,
      unit: 'pcs',
      trackStock: true,
      createdBy: admin._id,
    },
    {
      name: 'ERP Onboarding & Migration Pack',
      sku: 'NX-SVC-10',
      category: catSw._id,
      price: 2400,
      costPrice: 800,
      stockQuantity: 18,
      reservedQuantity: 2,
      minStock: 5,
      unit: 'pkg',
      trackStock: true,
      createdBy: admin._id,
    },
    {
      name: 'RFID Inventory Tag Pack (500x)',
      sku: 'NX-TAG-500',
      category: catHw._id,
      price: 160,
      costPrice: 75,
      stockQuantity: 6,
      reservedQuantity: 0,
      minStock: 10,
      unit: 'box',
      trackStock: true,
      createdBy: admin._id,
    },
  ]);

  // Clients
  const clients = await Client.insertMany([
    { name: 'Acme Global Tech', email: 'billing@acmeglobal.io', phone: '+1 415-890-2210', country: 'United States', address: '420 Market St, San Francisco, CA', createdBy: admin._id, created: daysAgo(150) },
    { name: 'Horizon Logistics', email: 'ap@horizonlogistics.com', phone: '+1 312-409-8821', country: 'United States', address: '180 Wacker Dr, Chicago, IL', createdBy: admin._id, created: daysAgo(110) },
    { name: 'Meridian Retail Group', email: 'finance@meridianretail.co', phone: '+44 20-7946-0192', country: 'United Kingdom', address: '22 Bishopsgate, London', createdBy: admin._id, created: daysAgo(85) },
    { name: 'Solis Energy Corp', email: 'accounts@solisenergy.com', phone: '+1 512-664-9012', country: 'United States', address: '600 Congress Ave, Austin, TX', createdBy: admin._id, created: daysAgo(45) },
    { name: 'Apex Healthcare Systems', email: 'procurement@apexhealth.org', phone: '+1 617-332-4501', country: 'United States', address: '100 Federal St, Boston, MA', createdBy: admin._id, created: daysAgo(18) },
    { name: 'Nimbus Cloud Labs', email: 'ops@nimbuslabs.dev', phone: '+1 206-711-0934', country: 'United States', address: '500 Pine St, Seattle, WA', createdBy: admin._id, created: daysAgo(9) },
  ]);

  // Leads across funnel stages
  await Lead.insertMany([
    { firstName: 'Elena', lastName: 'Vance', company: 'Vance Robotics', email: 'elena@vancerobotics.io', status: 'interested', source: 'Inbound Demo', country: 'US', createdBy: admin._id },
    { firstName: 'Marcus', lastName: 'Thorne', company: 'Thorne Manufacturing', email: 'm.thorne@thornemfg.com', status: 'interested', source: 'Partner Referral', country: 'US', createdBy: admin._id },
    { firstName: 'Priya', lastName: 'Kapoor', company: 'Kinetix Supply', email: 'priya@kinetixsupply.com', status: 'interested', source: 'LinkedIn', country: 'UK', createdBy: admin._id },
    { firstName: 'Daniel', lastName: 'Reyes', company: 'Pacific Freight', email: 'dreyes@pacificfreight.com', status: 'reached', source: 'Outbound', country: 'US', createdBy: admin._id },
    { firstName: 'Sophia', lastName: 'Lindqvist', company: 'Nordic Bio', email: 'sophia@nordicbio.se', status: 'reached', source: 'Webinar', country: 'SE', createdBy: admin._id },
    { firstName: 'Liam', lastName: 'OConnor', company: 'Emerald Retail', email: 'liam@emeraldretail.ie', status: 'reached', source: 'Website', country: 'IE', createdBy: admin._id },
    { firstName: 'Nadia', lastName: 'Hassan', company: 'Oasis Distribution', email: 'nadia@oasisdist.ae', status: 'new', source: 'Website', country: 'AE', createdBy: admin._id },
    { firstName: 'Ethan', lastName: 'Brooks', company: 'Summit Hardware', email: 'ebrooks@summithw.com', status: 'new', source: 'Inbound Demo', country: 'US', createdBy: admin._id },
    { firstName: 'Chloe', lastName: 'Martin', company: 'Atelier Co', email: 'chloe@atelier.fr', status: 'new', source: 'Search', country: 'FR', createdBy: admin._id },
    { firstName: 'Victor', lastName: 'Kovacs', company: 'Legacy Systems', email: 'vkovacs@legacy.hu', status: 'not interested', source: 'Cold Email', country: 'HU', createdBy: admin._id },
  ]);

  // Quotes
  const year = new Date().getFullYear();
  const quoteSpecs = [
    { num: 101, client: clients[0], prod: products[0], qty: 6, status: 'accepted', days: 140 },
    { num: 102, client: clients[1], prod: products[4], qty: 2, status: 'accepted', days: 95 },
    { num: 103, client: clients[2], prod: products[1], qty: 15, status: 'sent', days: 22 },
    { num: 104, client: clients[3], prod: products[0], qty: 4, status: 'pending', days: 14 },
    { num: 105, client: clients[4], prod: products[4], qty: 3, status: 'sent', days: 8 },
    { num: 106, client: clients[5], prod: products[1], qty: 10, status: 'draft', days: 3 },
    { num: 107, client: clients[2], prod: products[2], qty: 8, status: 'declined', days: 48 },
  ];

  for (const q of quoteSpecs) {
    const subTotal = q.prod.price * q.qty;
    const taxTotal = Math.round(subTotal * 0.1);
    const total = subTotal + taxTotal;
    await new Quote({
      createdBy: admin._id,
      number: q.num,
      year,
      date: daysAgo(q.days),
      expiredDate: daysFromNow(20),
      client: q.client._id,
      items: [{
        product: q.prod._id,
        productSnapshot: { name: q.prod.name, price: q.prod.price },
        itemName: q.prod.name,
        quantity: q.qty,
        price: q.prod.price,
        total: subTotal,
      }],
      taxRate: 10,
      subTotal,
      taxTotal,
      total,
      currency: 'USD',
      status: q.status,
    }).save();
  }

  // Invoices & matching Payments across last 6 months (including 3 overdue invoices!)
  const invoiceSpecs = [
    { num: 1001, client: clients[0], prod: products[0], qty: 8, dateAgo: 155, expAgo: 125, paidRatio: 1, status: 'sent' },
    { num: 1002, client: clients[1], prod: products[4], qty: 2, dateAgo: 125, expAgo: 95, paidRatio: 1, status: 'sent' },
    { num: 1003, client: clients[2], prod: products[1], qty: 20, dateAgo: 95, expAgo: 65, paidRatio: 1, status: 'sent' },
    { num: 1004, client: clients[0], prod: products[1], qty: 18, dateAgo: 70, expAgo: 40, paidRatio: 1, status: 'sent' },
    { num: 1005, client: clients[3], prod: products[0], qty: 5, dateAgo: 52, expAgo: 22, paidRatio: 0.5, status: 'sent' }, // overdue partial
    { num: 1006, client: clients[1], prod: products[2], qty: 12, dateAgo: 42, expAgo: 12, paidRatio: 0, status: 'pending' }, // overdue unpaid
    { num: 1007, client: clients[4], prod: products[4], qty: 2, dateAgo: 35, expAgo: 5, paidRatio: 0.25, status: 'sent' }, // overdue partial
    { num: 1008, client: clients[3], prod: products[1], qty: 12, dateAgo: 18, expAgo: -12, paidRatio: 1, status: 'sent' },
    { num: 1009, client: clients[4], prod: products[0], qty: 4, dateAgo: 9, expAgo: -21, paidRatio: 0.5, status: 'sent' },
    { num: 1010, client: clients[5], prod: products[4], qty: 1, dateAgo: 3, expAgo: -27, paidRatio: 0, status: 'pending' },
  ];

  let payNum = 500;
  for (const spec of invoiceSpecs) {
    const subTotal = spec.prod.price * spec.qty;
    const taxTotal = Math.round(subTotal * 0.1);
    const total = subTotal + taxTotal;
    const credit = Math.round(total * spec.paidRatio);
    const paymentStatus = spec.paidRatio === 1 ? 'paid' : spec.paidRatio > 0 ? 'partially' : 'unpaid';
    const expiredDate = spec.expAgo > 0 ? daysAgo(spec.expAgo) : daysFromNow(Math.abs(spec.expAgo));

    const inv = await new Invoice({
      createdBy: admin._id,
      number: spec.num,
      year,
      date: daysAgo(spec.dateAgo),
      expiredDate,
      client: spec.client._id,
      items: [{
        product: spec.prod._id,
        productSnapshot: { name: spec.prod.name, price: spec.prod.price },
        itemName: spec.prod.name,
        quantity: spec.qty,
        price: spec.prod.price,
        total: subTotal,
      }],
      taxRate: 10,
      subTotal,
      taxTotal,
      total,
      credit,
      currency: 'USD',
      paymentStatus,
      isOverdue: spec.expAgo > 0 && paymentStatus !== 'paid',
      status: spec.status,
    }).save();

    if (credit > 0) {
      payNum += 1;
      const payment = await new Payment({
        createdBy: admin._id,
        number: payNum,
        client: spec.client._id,
        invoice: inv._id,
        date: daysAgo(Math.max(1, spec.dateAgo - 4)),
        amount: credit,
        currency: 'USD',
        paymentMode: payNum % 2 === 0 ? pmBank._id : pmCard._id,
        ref: `TXN-${payNum}`,
        description: `Payment for Invoice #${spec.num}`,
      }).save();

      await Invoice.updateOne({ _id: inv._id }, { $push: { payment: payment._id } }).exec();
    }
  }

  await Setting.updateOne({ settingKey: 'last_invoice_number' }, { $set: { settingValue: 1010 } }).exec();
  await Setting.updateOne({ settingKey: 'last_quote_number' }, { $set: { settingValue: 107 } }).exec();
  await Setting.updateOne({ settingKey: 'last_payment_number' }, { $set: { settingValue: payNum } }).exec();

  console.log('Seeded NexaFlow demo ERP/CRM dataset successfully!');
  await mongoose.disconnect();
  process.exit(0);
}

seedDemoData().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

export {};
