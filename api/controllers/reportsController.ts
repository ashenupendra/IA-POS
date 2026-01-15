import { Request, Response } from 'express';
import prisma from '../config/prisma';

export const getSalesSummary = async (req: Request, res: Response) => {
  try {
    // Get total revenue today
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todaySales = await prisma.payment.aggregate({
      where: {
        paymentTime: { gte: today },
        status: 'completed'
      },
      _sum: { amount: true },
      _count: { id: true }
    });

    // Get total revenue all time
    const totalSales = await prisma.payment.aggregate({
      where: { status: 'completed' },
      _sum: { amount: true },
      _count: { id: true }
    });

    // Get recent transactions
    const recentTransactions = await prisma.payment.findMany({
      take: 10,
      orderBy: { paymentTime: 'desc' },
      include: {
        order: {
          include: {
            table: true
          }
        }
      }
    });

    // Get popular items (simple count)
    // This is a bit complex with Prisma without raw SQL for aggregation on related tables, 
    // but let's try a simple approach or just skip for now to keep it robust.
    // We'll just return the sales data.

    res.json({
      today: {
        revenue: todaySales._sum.amount || 0,
        orders: todaySales._count.id || 0
      },
      total: {
        revenue: totalSales._sum.amount || 0,
        orders: totalSales._count.id || 0
      },
      recentTransactions
    });
  } catch (error) {
    console.error('Failed to fetch reports', error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
};
