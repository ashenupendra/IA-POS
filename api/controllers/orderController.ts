import { Request, Response } from 'express';
import prisma from '../config/prisma';

export const createOrder = async (req: Request, res: Response) => {
  try {
    const { tableId, items, specialInstructions } = req.body;
    // items: [{ menuItemId, quantity, specialInstructions }]

    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    // Calculate totals
    let subtotal = 0;
    const orderItemsData = [];

    for (const item of items) {
      const menuItem = await prisma.menuItem.findUnique({ where: { id: item.menuItemId } });
      if (menuItem) {
        const itemTotal = Number(menuItem.price) * item.quantity;
        subtotal += itemTotal;
        orderItemsData.push({
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          unitPrice: menuItem.price,
          specialInstructions: item.specialInstructions
        });
      }
    }

    const taxRate = 0.1; // 10% tax
    const taxAmount = subtotal * taxRate;
    const totalAmount = subtotal + taxAmount;

    const order = await prisma.order.create({
      data: {
        tableId,
        waiterId: req.user.id,
        status: 'pending',
        subtotal,
        taxAmount,
        totalAmount,
        specialInstructions,
        orderItems: {
          create: orderItemsData
        }
      },
      include: {
        orderItems: {
          include: { menuItem: true }
        }
      }
    });

    // Update table status to occupied
    await prisma.table.update({
      where: { id: tableId },
      data: { status: 'occupied' }
    });

    res.status(201).json(order);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create order' });
  }
};

export const getActiveOrders = async (req: Request, res: Response) => {
  try {
    const orders = await prisma.order.findMany({
      where: {
        status: { notIn: ['completed', 'cancelled'] }
      },
      include: {
        table: true,
        waiter: { select: { username: true } },
        orderItems: { include: { menuItem: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
};

export const updateOrderStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const order = await prisma.order.update({
      where: { id },
      data: { status }
    });
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update order status' });
  }
};
