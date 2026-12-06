const mongoose = require('mongoose');

import type { Request, Response } from 'express';

const summary = async (Model: any, req: Request, res: Response) => {
  const statuses = ['draft', 'pending', 'sent', 'accepted', 'declined', 'expired'];

  const response = await Model.aggregate([
    { $match: { removed: false } },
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
          { $project: { _id: 0, total: '$total', count: '$count' } },
        ],
        statusCounts: [
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 },
              total: { $sum: '$total' },
            },
          },
          { $project: { _id: 0, status: '$_id', count: '$count', total: '$total' } },
        ],
      },
    },
  ]);

  const totals = response[0]?.totals?.[0] || { total: 0, count: 0 };
  const totalCount = totals.count || 0;
  const statusCounts = response[0]?.statusCounts || [];

  const performance = statuses.map((status) => {
    const found = statusCounts.find((item: { status: string }) => item.status === status);
    const count = found ? found.count : 0;
    return {
      status,
      count,
      total: found ? found.total : 0,
      percentage: totalCount > 0 ? Math.round((count / totalCount) * 100) : 0,
    };
  });

  const acceptedItem = statusCounts.find((item: { status: string }) => item.status === 'accepted');
  const conversionRate =
    totalCount > 0 && acceptedItem ? Math.round((acceptedItem.count / totalCount) * 100) : 0;

  return res.status(200).json({
    success: true,
    result: {
      total: totals.total || 0,
      count: totalCount,
      conversionRate,
      performance,
    },
    message: 'Successfully fetched quote summary',
  });
};

module.exports = summary;

export {};
