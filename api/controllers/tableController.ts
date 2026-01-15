import { Request, Response } from 'express';
import prisma from '../config/prisma';

export const getAllTables = async (req: Request, res: Response) => {
  try {
    const tables = await prisma.table.findMany({
      orderBy: { tableNumber: 'asc' },
      include: {
        assignedWaiter: {
          select: { username: true, id: true }
        },
        orders: {
          where: { status: { notIn: ['completed', 'cancelled'] } },
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    });
    res.json(tables);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch tables' });
  }
};

export const updateTableStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, assignedWaiterId } = req.body;
    
    const table = await prisma.table.update({
      where: { id },
      data: {
        status,
        assignedWaiterId
      },
    });
    res.json(table);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update table status' });
  }
};
