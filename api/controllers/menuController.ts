import { Request, Response } from 'express';
import prisma from '../config/prisma';

export const getAllItems = async (req: Request, res: Response) => {
  try {
    const { category, search } = req.query;
    
    const where: any = {};
    if (category) {
      where.category = String(category);
    }
    if (search) {
      where.name = { contains: String(search), mode: 'insensitive' };
    }

    const items = await prisma.menuItem.findMany({
      where,
      orderBy: { category: 'asc' },
    });
    res.json(items);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch menu items' });
  }
};

export const createItem = async (req: Request, res: Response) => {
  try {
    const { name, description, price, category, imageUrl } = req.body;
    const item = await prisma.menuItem.create({
      data: {
        name,
        description,
        price,
        category,
        imageUrl,
      },
    });
    res.status(201).json(item);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create menu item' });
  }
};

export const updateItem = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, description, price, category, isAvailable, imageUrl } = req.body;
    const item = await prisma.menuItem.update({
      where: { id },
      data: {
        name,
        description,
        price,
        category,
        isAvailable,
        imageUrl,
      },
    });
    res.json(item);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update menu item' });
  }
};

export const deleteItem = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.menuItem.delete({
      where: { id },
    });
    res.json({ message: 'Menu item deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete menu item' });
  }
};
