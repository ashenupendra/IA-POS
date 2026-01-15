import { Request, Response } from 'express';
import prisma from '../config/prisma';

export const generateBill = async (req: Request, res: Response) => {
  try {
    const { orderId } = req.body;
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        orderItems: { include: { menuItem: true } },
        table: true
      }
    });

    if (!order) return res.status(404).json({ error: 'Order not found' });

    res.json(order);
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate bill' });
  }
};

export const processPayment = async (req: Request, res: Response) => {
  try {
    const { orderId, amount, paymentMethod } = req.body;

    const payment = await prisma.payment.create({
      data: {
        orderId,
        amount,
        paymentMethod,
        status: 'completed'
      }
    });

    // Update order status
    const order = await prisma.order.update({
      where: { id: orderId },
      data: { 
        status: 'completed',
        completedTime: new Date()
      }
    });

    // Update table status
    await prisma.table.update({
      where: { id: order.tableId },
      data: { status: 'cleaning' } // Or available
    });

    res.json(payment);
  } catch (error) {
    res.status(500).json({ error: 'Failed to process payment' });
  }
};
