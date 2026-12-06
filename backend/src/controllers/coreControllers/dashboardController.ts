const mongoose = require('mongoose');
const moment = require('moment');

import type { Request, Response } from 'express';

type RangeKey = '7d' | '30d' | '90d' | '12m' | 'all';

function getDateWindow(range: RangeKey): { start: Date | null; granularity: 'day' | 'month' } {
  const now = moment();
  switch (range) {
    case '7d':
      return { start: now.clone().subtract(6, 'days').startOf('day').toDate(), granularity: 'day' };
    case '30d':
      return { start: now.clone().subtract(29, 'days').startOf('day').toDate(), granularity: 'day' };
    case '90d':
      return { start: now.clone().subtract(2, 'months').startOf('month').toDate(), granularity: 'month' };
    case '12m':
      return { start: now.clone().subtract(11, 'months').startOf('month').toDate(), granularity: 'month' };
    case 'all':
    default:
      return { start: null, granularity: 'month' };
  }
}

function buildTrendSkeleton(range: RangeKey) {
  const now = moment();
  const buckets: Array<{ key: string; label: string; invoiced: number; collected: number; quoted: number }> = [];

  if (range === '7d' || range === '30d') {
    const days = range === '7d' ? 7 : 30;
    for (let i = days - 1; i >= 0; i--) {
      const d = now.clone().subtract(i, 'days');
      buckets.push({
        key: d.format('YYYY-MM-DD'),
        label: d.format(range === '7d' ? 'ddd D' : 'MMM D'),
        invoiced: 0,
        collected: 0,
        quoted: 0,
      });
    }
    return { buckets, format: '%Y-%m-%d' };
  }

  const months = range === '90d' ? 3 : range === 'all' ? 12 : 12;
  for (let i = months - 1; i >= 0; i--) {
    const m = now.clone().subtract(i, 'months');
    buckets.push({
      key: m.format('YYYY-MM'),
      label: m.format('MMM YY'),
      invoiced: 0,
      collected: 0,
      quoted: 0,
    });
  }
  return { buckets, format: '%Y-%m' };
}

const analytics = async (req: Request, res: Response) => {
  const rawRange = String(req.query.range || '12m') as RangeKey;
  const range: RangeKey = ['7d', '30d', '90d', '12m', 'all'].includes(rawRange) ? rawRange : '12m';

  const Invoice = mongoose.model('Invoice');
  const Payment = mongoose.model('Payment');
  const Quote = mongoose.model('Quote');
  const Client = mongoose.model('Client');
  const Lead = mongoose.model('Lead');
  const Product = mongoose.model('Product');

  const { start } = getDateWindow(range);
  const dateFilter = start ? { date: { $gte: start } } : {};
  const createdFilter = start ? { created: { $gte: start } } : {};
  const now = new Date();
  const { buckets, format } = buildTrendSkeleton(range);

  const [
    invoiceAgg,
    overdueInvoicesRaw,
    paymentAgg,
    quoteAgg,
    clientCounts,
    leadCounts,
    productAgg,
    lowStockProducts,
    topClientsRaw,
    invoiceTrendRaw,
    paymentTrendRaw,
    quoteTrendRaw,
  ] = await Promise.all([
    Invoice.aggregate([
      { $match: { removed: false, ...dateFilter } },
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                total: { $sum: '$total' },
                count: { $sum: 1 },
              },
            },
          ],
          unpaid: [
            { $match: { paymentStatus: { $in: ['unpaid', 'partially'] } } },
            {
              $group: {
                _id: null,
                amount: { $sum: { $max: [0, { $subtract: ['$total', { $ifNull: ['$credit', 0] }] }] } },
              },
            },
          ],
          overdue: [
            {
              $match: {
                paymentStatus: { $in: ['unpaid', 'partially'] },
                expiredDate: { $lt: now },
              },
            },
            {
              $group: {
                _id: null,
                amount: { $sum: { $max: [0, { $subtract: ['$total', { $ifNull: ['$credit', 0] }] }] } },
                count: { $sum: 1 },
              },
            },
          ],
          paidCount: [
            { $match: { paymentStatus: 'paid' } },
            { $count: 'count' },
          ],
          statusBreakdown: [
            { $group: { _id: '$paymentStatus', count: { $sum: 1 }, total: { $sum: '$total' } } },
          ],
        },
      },
    ]),
    Invoice.find({
      removed: false,
      paymentStatus: { $in: ['unpaid', 'partially'] },
      expiredDate: { $lt: now },
    })
      .sort({ expiredDate: 1 })
      .limit(6)
      .lean()
      .exec(),
    Payment.aggregate([
      { $match: { removed: false, ...dateFilter } },
      {
        $group: {
          _id: null,
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Quote.aggregate([
      { $match: { removed: false, ...dateFilter } },
      {
        $facet: {
          totals: [
            { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } },
          ],
          accepted: [
            { $match: { status: 'accepted' } },
            { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } },
          ],
          statusBreakdown: [
            { $group: { _id: '$status', count: { $sum: 1 }, total: { $sum: '$total' } } },
          ],
        },
      },
    ]),
    Promise.all([
      Client.countDocuments({ removed: false, enabled: true }),
      Client.countDocuments({ removed: false, enabled: true, ...createdFilter }),
      Invoice.distinct('client', { removed: false }),
    ]),
    Promise.all([
      Lead.countDocuments({ removed: false }),
      Lead.countDocuments({ removed: false, status: 'new' }),
      Lead.countDocuments({ removed: false, status: 'reached' }),
      Lead.countDocuments({ removed: false, status: 'interested' }),
    ]),
    Product.aggregate([
      { $match: { removed: false } },
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalStockQuantity: { $sum: { $ifNull: ['$stockQuantity', 0] } },
          totalReservedQuantity: { $sum: { $ifNull: ['$reservedQuantity', 0] } },
          inventoryValue: {
            $sum: {
              $multiply: [
                { $ifNull: ['$stockQuantity', 0] },
                { $ifNull: ['$costPrice', { $ifNull: ['$price', 0] }] },
              ],
            },
          },
          lowStockCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$trackStock', true] },
                    { $lte: ['$stockQuantity', '$minStock'] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          outOfStockCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$trackStock', true] },
                    { $lte: ['$stockQuantity', 0] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    Product.find({
      removed: false,
      trackStock: true,
      $expr: { $lte: ['$stockQuantity', '$minStock'] },
    })
      .sort({ stockQuantity: 1 })
      .limit(6)
      .select('name sku stockQuantity reservedQuantity minStock unit price')
      .lean()
      .exec(),
    Invoice.aggregate([
      { $match: { removed: false, ...dateFilter } },
      {
        $group: {
          _id: '$client',
          totalBilled: { $sum: '$total' },
          totalPaid: { $sum: { $ifNull: ['$credit', 0] } },
          invoiceCount: { $sum: 1 },
        },
      },
      { $sort: { totalBilled: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: Client.collection.name,
          localField: '_id',
          foreignField: '_id',
          as: 'clientDoc',
        },
      },
      { $unwind: { path: '$clientDoc', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          name: { $ifNull: ['$clientDoc.name', 'Unknown Client'] },
          email: { $ifNull: ['$clientDoc.email', ''] },
          totalBilled: 1,
          totalPaid: 1,
          invoiceCount: 1,
        },
      },
    ]),
    Invoice.aggregate([
      { $match: { removed: false, ...(start ? { date: { $gte: start } } : {}) } },
      {
        $group: {
          _id: { $dateToString: { format, date: '$date' } },
          total: { $sum: '$total' },
        },
      },
    ]),
    Payment.aggregate([
      { $match: { removed: false, ...(start ? { date: { $gte: start } } : {}) } },
      {
        $group: {
          _id: { $dateToString: { format, date: '$date' } },
          total: { $sum: '$amount' },
        },
      },
    ]),
    Quote.aggregate([
      { $match: { removed: false, ...(start ? { date: { $gte: start } } : {}) } },
      {
        $group: {
          _id: { $dateToString: { format, date: '$date' } },
          total: { $sum: '$total' },
        },
      },
    ]),
  ]);

  const invTotals = invoiceAgg[0]?.totals?.[0] || { total: 0, count: 0 };
  const invoicedTotal = invTotals.total || 0;
  const invoicedCount = invTotals.count || 0;
  const avgInvoiceValue = invoicedCount > 0 ? Math.round(invoicedTotal / invoicedCount) : 0;
  const outstandingTotal = invoiceAgg[0]?.unpaid?.[0]?.amount || 0;
  const overdueData = invoiceAgg[0]?.overdue?.[0] || { amount: 0, count: 0 };
  const paidInvoicesCount = invoiceAgg[0]?.paidCount?.[0]?.count || 0;

  const payTotals = paymentAgg[0] || { total: 0, count: 0 };
  const collectedTotal = payTotals.total || 0;
  const paymentsCount = payTotals.count || 0;
  const collectionRate =
    invoicedTotal > 0 ? Math.min(100, Math.round((collectedTotal / invoicedTotal) * 100)) : 0;

  const qTotals = quoteAgg[0]?.totals?.[0] || { total: 0, count: 0 };
  const qAccepted = quoteAgg[0]?.accepted?.[0] || { total: 0, count: 0 };
  const quoteTotal = qTotals.total || 0;
  const quoteCount = qTotals.count || 0;
  const quoteWinRate = quoteCount > 0 ? Math.round((qAccepted.count / quoteCount) * 100) : 0;

  const [totalClients, newClients, activeClientIds] = clientCounts;
  const activeClients = activeClientIds.length;

  const [totalLeads, newLeads, reachedLeads, interestedLeads] = leadCounts;
  const leadConversionRate =
    totalLeads > 0 ? Math.round(((interestedLeads + quoteCount) / (totalLeads + quoteCount)) * 100) : 0;

  const prodStats = productAgg[0] || {
    totalProducts: 0,
    totalStockQuantity: 0,
    totalReservedQuantity: 0,
    inventoryValue: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
  };

  // Merge trend series into buckets
  const bucketMap = new Map(buckets.map((b) => [b.key, b]));
  for (const row of invoiceTrendRaw) {
    const b = bucketMap.get(row._id);
    if (b) b.invoiced = Math.round(row.total || 0);
  }
  for (const row of paymentTrendRaw) {
    const b = bucketMap.get(row._id);
    if (b) b.collected = Math.round(row.total || 0);
  }
  for (const row of quoteTrendRaw) {
    const b = bucketMap.get(row._id);
    if (b) b.quoted = Math.round(row.total || 0);
  }

  // Enrich overdue invoices with client name and days overdue
  const clientIds = overdueInvoicesRaw
    .map((inv: any) => inv.client?._id || inv.client)
    .filter(Boolean);
  const clientDocs = await Client.find({ _id: { $in: clientIds } }).select('name').lean().exec();
  const clientNameMap = new Map(clientDocs.map((c: any) => [String(c._id), c.name]));

  const overdueInvoices = overdueInvoicesRaw.map((inv: any) => {
    const clientId = String(inv.client?._id || inv.client || '');
    const clientName = inv.client?.name || clientNameMap.get(clientId) || 'Client';
    const balanceDue = Math.max(0, (inv.total || 0) - (inv.credit || 0));
    const daysOverdue = Math.max(
      1,
      Math.floor((now.getTime() - new Date(inv.expiredDate).getTime()) / (1000 * 60 * 60 * 24))
    );
    return {
      _id: inv._id,
      number: inv.number,
      year: inv.year,
      clientName,
      total: inv.total || 0,
      credit: inv.credit || 0,
      balanceDue,
      currency: inv.currency || 'USD',
      expiredDate: inv.expiredDate,
      daysOverdue,
      paymentStatus: inv.paymentStatus,
    };
  });

  const funnelBase = Math.max(totalLeads, quoteCount, invoicedCount, 1);
  const funnel = [
    { stage: 'New Leads', count: newLeads, percentage: Math.round((newLeads / funnelBase) * 100), route: '/lead', color: '#6366F1' },
    { stage: 'Reached', count: reachedLeads, percentage: Math.round((reachedLeads / funnelBase) * 100), route: '/lead', color: '#3B82F6' },
    { stage: 'Interested', count: interestedLeads, percentage: Math.round((interestedLeads / funnelBase) * 100), route: '/lead', color: '#06B6D4' },
    { stage: 'Quoted', count: quoteCount, percentage: Math.round((quoteCount / funnelBase) * 100), route: '/quote', color: '#8B5CF6' },
    { stage: 'Invoiced', count: invoicedCount, percentage: Math.round((invoicedCount / funnelBase) * 100), route: '/invoice', color: '#F59E0B' },
    { stage: 'Paid', count: paidInvoicesCount, percentage: Math.round((paidInvoicesCount / funnelBase) * 100), route: '/payment', color: '#10B981' },
  ];

  return res.status(200).json({
    success: true,
    result: {
      range,
      kpis: {
        invoicedTotal,
        invoicedCount,
        avgInvoiceValue,
        collectedTotal,
        paymentsCount,
        collectionRate,
        outstandingTotal,
        overdueTotal: overdueData.amount || 0,
        overdueCount: overdueData.count || 0,
        quoteTotal,
        quoteCount,
        quoteWinRate,
        activeClients,
        totalClients,
        newClients,
        totalLeads,
        interestedLeads,
        leadConversionRate,
        inventoryValue: Math.round(prodStats.inventoryValue || 0),
        lowStockCount: prodStats.lowStockCount || 0,
        outOfStockCount: prodStats.outOfStockCount || 0,
        totalProducts: prodStats.totalProducts || 0,
        availableUnits: (prodStats.totalStockQuantity || 0) - (prodStats.totalReservedQuantity || 0),
      },
      revenueTrend: buckets,
      funnel,
      overdueInvoices,
      lowStockProducts,
      topClients: topClientsRaw,
      invoiceBreakdown: invoiceAgg[0]?.statusBreakdown || [],
      quoteBreakdown: quoteAgg[0]?.statusBreakdown || [],
    },
    message: 'Successfully fetched dashboard analytics',
  });
};

module.exports = { analytics };

export {};
