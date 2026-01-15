import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { Plus, ShoppingCart, ChefHat, Clock, CheckCircle, X, Minus } from 'lucide-react';
import { cn } from '../lib/utils';

interface Order {
  id: string;
  table: { tableNumber: string };
  waiter: { username: string };
  status: string;
  totalAmount: number;
  orderItems: {
    id: string;
    quantity: number;
    menuItem: { name: string; price: number };
  }[];
  createdAt: string;
}

interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  isAvailable: boolean;
}

interface Table {
  id: string;
  tableNumber: string;
  status: string;
}

interface CartItem extends MenuItem {
  quantity: number;
  specialInstructions: string;
}

export default function Orders() {
  const { token } = useAuthStore();
  const [view, setView] = useState<'list' | 'create'>('list');
  const [activeOrders, setActiveOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);

  // Create Order State
  const [tables, setTables] = useState<Table[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedTableId, setSelectedTableId] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('');

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await fetch('http://localhost:3001/api/orders/active', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setActiveOrders(data);
    } catch (error) {
      console.error('Failed to fetch orders', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCreateData = async () => {
    try {
      const [tablesRes, menuRes] = await Promise.all([
        fetch('http://localhost:3001/api/tables', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('http://localhost:3001/api/menu/items', { headers: { Authorization: `Bearer ${token}` } })
      ]);
      const tablesData = await tablesRes.json();
      const menuData = await menuRes.json();
      
      setTables(tablesData.filter((t: Table) => t.status === 'available' || t.status === 'occupied')); // Allow adding to occupied tables too? Usually yes for adding items.
      setMenuItems(menuData.filter((i: MenuItem) => i.isAvailable));
    } catch (error) {
      console.error('Failed to fetch data', error);
    }
  };

  useEffect(() => {
    if (view === 'list') fetchOrders();
    else fetchCreateData();
  }, [view, token]);

  const updateOrderStatus = async (id: string, status: string) => {
    try {
      await fetch(`http://localhost:3001/api/orders/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      fetchOrders();
    } catch (error) {
      console.error('Failed to update status', error);
    }
  };

  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        return prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { ...item, quantity: 1, specialInstructions: '' }];
    });
  };

  const updateCartQuantity = (itemId: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === itemId) {
        return { ...item, quantity: Math.max(0, item.quantity + delta) };
      }
      return item;
    }).filter(i => i.quantity > 0));
  };

  const submitOrder = async () => {
    if (!selectedTableId || cart.length === 0) return;
    try {
      const res = await fetch('http://localhost:3001/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          tableId: selectedTableId,
          items: cart.map(i => ({
            menuItemId: i.id,
            quantity: i.quantity,
            specialInstructions: i.specialInstructions
          }))
        })
      });

      if (res.ok) {
        setView('list');
        setCart([]);
        setSelectedTableId('');
      }
    } catch (error) {
      console.error('Failed to create order', error);
    }
  };

  const categories = Array.from(new Set(menuItems.map(i => i.category)));

  return (
    <div className="p-6 h-[calc(100vh-4rem)] flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Orders</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setView('list')}
            className={cn(
              "px-4 py-2 rounded-lg",
              view === 'list' ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-700"
            )}
          >
            Active Orders
          </button>
          <button
            onClick={() => setView('create')}
            className={cn(
              "px-4 py-2 rounded-lg flex items-center gap-2",
              view === 'create' ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-700"
            )}
          >
            <Plus size={20} /> New Order
          </button>
        </div>
      </div>

      {view === 'list' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 overflow-auto">
          {activeOrders.map(order => (
            <div key={order.id} className="bg-white border rounded-lg shadow-sm p-4 flex flex-col">
              <div className="flex justify-between items-start mb-4 pb-4 border-b">
                <div>
                  <h3 className="text-xl font-bold">Table {order.table.tableNumber}</h3>
                  <p className="text-sm text-gray-500">Waiter: {order.waiter.username}</p>
                </div>
                <div className={cn(
                  "px-3 py-1 rounded-full text-xs font-semibold uppercase",
                  order.status === 'ready' ? "bg-green-100 text-green-800" :
                  order.status === 'preparing' ? "bg-yellow-100 text-yellow-800" :
                  "bg-gray-100 text-gray-800"
                )}>
                  {order.status}
                </div>
              </div>
              
              <div className="flex-1 mb-4 overflow-auto max-h-40">
                {order.orderItems.map((item, idx) => (
                  <div key={idx} className="flex justify-between py-1 text-sm">
                    <span>{item.quantity}x {item.menuItem.name}</span>
                    <span className="text-gray-600">${(Number(item.menuItem.price) * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="mt-auto pt-4 border-t">
                <div className="flex justify-between font-bold text-lg mb-4">
                  <span>Total</span>
                  <span>${Number(order.totalAmount).toFixed(2)}</span>
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  {order.status === 'pending' && (
                    <button 
                      onClick={() => updateOrderStatus(order.id, 'confirmed')}
                      className="col-span-2 bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
                    >
                      Confirm Order
                    </button>
                  )}
                  {order.status === 'confirmed' && (
                    <button 
                      onClick={() => updateOrderStatus(order.id, 'preparing')}
                      className="col-span-2 bg-yellow-500 text-white py-2 rounded hover:bg-yellow-600"
                    >
                      Start Preparing
                    </button>
                  )}
                  {order.status === 'preparing' && (
                    <button 
                      onClick={() => updateOrderStatus(order.id, 'ready')}
                      className="col-span-2 bg-green-500 text-white py-2 rounded hover:bg-green-600"
                    >
                      Mark Ready
                    </button>
                  )}
                  {order.status === 'ready' && (
                    <button 
                      onClick={() => updateOrderStatus(order.id, 'served')}
                      className="col-span-2 bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
                    >
                      Mark Served
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
          {activeOrders.length === 0 && (
            <div className="col-span-full text-center py-20 text-gray-500">
              No active orders found
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row gap-6 h-full overflow-hidden">
          {/* Left Panel: Menu & Table Selection */}
          <div className="flex-1 flex flex-col overflow-hidden bg-white rounded-lg border shadow-sm">
            <div className="p-4 border-b">
              <label className="block text-sm font-medium mb-2">Select Table</label>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {tables.map(table => (
                  <button
                    key={table.id}
                    onClick={() => setSelectedTableId(table.id)}
                    className={cn(
                      "px-4 py-2 rounded-lg border whitespace-nowrap",
                      selectedTableId === table.id 
                        ? "bg-blue-600 text-white border-blue-600" 
                        : "bg-gray-50 hover:bg-gray-100"
                    )}
                  >
                    Table {table.tableNumber}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 border-b overflow-x-auto">
              <div className="flex gap-2">
                <button
                  onClick={() => setCategoryFilter('')}
                  className={cn(
                    "px-3 py-1 rounded-full text-sm",
                    categoryFilter === '' ? "bg-gray-800 text-white" : "bg-gray-100 text-gray-700"
                  )}
                >
                  All
                </button>
                {categories.map(c => (
                  <button
                    key={c}
                    onClick={() => setCategoryFilter(c)}
                    className={cn(
                      "px-3 py-1 rounded-full text-sm",
                      categoryFilter === c ? "bg-gray-800 text-white" : "bg-gray-100 text-gray-700"
                    )}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 md:grid-cols-3 gap-4">
              {menuItems
                .filter(item => !categoryFilter || item.category === categoryFilter)
                .map(item => (
                <button
                  key={item.id}
                  onClick={() => addToCart(item)}
                  className="flex flex-col items-start p-3 border rounded-lg hover:border-blue-500 hover:shadow-md transition-all text-left"
                >
                  <div className="font-semibold">{item.name}</div>
                  <div className="text-blue-600 font-bold mt-1">${Number(item.price).toFixed(2)}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Right Panel: Cart */}
          <div className="w-full lg:w-96 bg-white rounded-lg border shadow-sm flex flex-col h-full">
            <div className="p-4 border-b bg-gray-50">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <ShoppingCart size={20} /> Current Order
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {cart.length === 0 ? (
                <div className="text-center text-gray-400 py-10">Cart is empty</div>
              ) : (
                <div className="space-y-4">
                  {cart.map(item => (
                    <div key={item.id} className="flex justify-between items-center">
                      <div className="flex-1">
                        <div className="font-medium">{item.name}</div>
                        <div className="text-sm text-gray-500">${Number(item.price).toFixed(2)}</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => updateCartQuantity(item.id, -1)}
                          className="p-1 rounded-full bg-gray-100 hover:bg-gray-200"
                        >
                          <Minus size={16} />
                        </button>
                        <span className="w-4 text-center">{item.quantity}</span>
                        <button 
                          onClick={() => updateCartQuantity(item.id, 1)}
                          className="p-1 rounded-full bg-gray-100 hover:bg-gray-200"
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 border-t bg-gray-50">
              <div className="flex justify-between mb-2">
                <span className="text-gray-600">Subtotal</span>
                <span>${cart.reduce((sum, i) => sum + (Number(i.price) * i.quantity), 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between mb-4 text-lg font-bold">
                <span>Total</span>
                <span>${cart.reduce((sum, i) => sum + (Number(i.price) * i.quantity), 0).toFixed(2)}</span>
              </div>
              <button
                disabled={!selectedTableId || cart.length === 0}
                onClick={submitOrder}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Place Order
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
