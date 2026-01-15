import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { CreditCard, Banknote, Smartphone, Printer, CheckCircle } from 'lucide-react';
import { cn } from '../lib/utils';

interface Order {
  id: string;
  table: { tableNumber: string };
  waiter: { username: string };
  status: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  orderItems: {
    menuItem: { name: string; price: number };
    quantity: number;
  }[];
}

export default function Billing() {
  const { token } = useAuthStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [processing, setProcessing] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);

  const fetchOrders = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/orders/active', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setOrders(data);
    } catch (error) {
      console.error('Failed to fetch orders', error);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [token]);

  const handlePayment = async () => {
    if (!selectedOrder) return;
    setProcessing(true);
    try {
      const res = await fetch('http://localhost:3001/api/billing/payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          orderId: selectedOrder.id,
          amount: selectedOrder.totalAmount,
          paymentMethod
        })
      });

      if (res.ok) {
        setShowReceipt(true);
        fetchOrders();
      }
    } catch (error) {
      console.error('Payment failed', error);
    } finally {
      setProcessing(false);
    }
  };

  const closeReceipt = () => {
    setShowReceipt(false);
    setSelectedOrder(null);
  };

  return (
    <div className="p-6 h-[calc(100vh-4rem)] flex gap-6">
      {/* Order List */}
      <div className="w-1/3 bg-white rounded-lg border shadow-sm flex flex-col">
        <div className="p-4 border-b">
          <h2 className="text-lg font-bold">Pending Bills</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {orders.map(order => (
            <button
              key={order.id}
              onClick={() => setSelectedOrder(order)}
              className={cn(
                "w-full text-left p-4 rounded-lg border transition-all",
                selectedOrder?.id === order.id
                  ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500"
                  : "hover:bg-gray-50"
              )}
            >
              <div className="flex justify-between items-center mb-2">
                <span className="font-bold text-lg">Table {order.table.tableNumber}</span>
                <span className={cn(
                  "px-2 py-0.5 rounded text-xs uppercase",
                  order.status === 'served' ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
                )}>
                  {order.status}
                </span>
              </div>
              <div className="flex justify-between text-sm text-gray-600">
                <span>{order.orderItems.length} items</span>
                <span className="font-bold text-black">${Number(order.totalAmount).toFixed(2)}</span>
              </div>
            </button>
          ))}
          {orders.length === 0 && (
            <div className="text-center text-gray-500 py-10">No pending orders</div>
          )}
        </div>
      </div>

      {/* Bill Details */}
      <div className="flex-1 bg-white rounded-lg border shadow-sm flex flex-col">
        {selectedOrder ? (
          <>
            <div className="p-6 border-b">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-2xl font-bold mb-1">Bill Details</h2>
                  <p className="text-gray-500">Order #{selectedOrder.id.slice(0, 8)}</p>
                </div>
                <div className="text-right">
                  <div className="text-sm text-gray-500">Date</div>
                  <div className="font-medium">{new Date().toLocaleDateString()}</div>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-sm text-gray-500 border-b">
                    <th className="pb-3">Item</th>
                    <th className="pb-3 text-center">Qty</th>
                    <th className="pb-3 text-right">Price</th>
                    <th className="pb-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {selectedOrder.orderItems.map((item, i) => (
                    <tr key={i}>
                      <td className="py-3">{item.menuItem.name}</td>
                      <td className="py-3 text-center">{item.quantity}</td>
                      <td className="py-3 text-right">${Number(item.menuItem.price).toFixed(2)}</td>
                      <td className="py-3 text-right font-medium">
                        ${(Number(item.menuItem.price) * item.quantity).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-6 bg-gray-50 border-t">
              <div className="space-y-2 mb-6">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>${Number(selectedOrder.subtotal).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Tax (10%)</span>
                  <span>${Number(selectedOrder.taxAmount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-2xl font-bold pt-2 border-t">
                  <span>Total</span>
                  <span>${Number(selectedOrder.totalAmount).toFixed(2)}</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-6">
                <button
                  onClick={() => setPaymentMethod('cash')}
                  className={cn(
                    "flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all",
                    paymentMethod === 'cash'
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-gray-200 hover:border-blue-200"
                  )}
                >
                  <Banknote className="mb-2" />
                  <span className="font-medium">Cash</span>
                </button>
                <button
                  onClick={() => setPaymentMethod('card')}
                  className={cn(
                    "flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all",
                    paymentMethod === 'card'
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-gray-200 hover:border-blue-200"
                  )}
                >
                  <CreditCard className="mb-2" />
                  <span className="font-medium">Card</span>
                </button>
                <button
                  onClick={() => setPaymentMethod('digital')}
                  className={cn(
                    "flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all",
                    paymentMethod === 'digital'
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-gray-200 hover:border-blue-200"
                  )}
                >
                  <Smartphone className="mb-2" />
                  <span className="font-medium">Digital</span>
                </button>
              </div>

              <button
                onClick={handlePayment}
                disabled={processing}
                className="w-full bg-blue-600 text-white py-4 rounded-lg font-bold text-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {processing ? 'Processing...' : `Pay $${Number(selectedOrder.totalAmount).toFixed(2)}`}
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-gray-400">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <Banknote size={32} />
            </div>
            <p>Select an order to generate bill</p>
          </div>
        )}
      </div>

      {/* Receipt Modal */}
      {showReceipt && selectedOrder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-lg w-96 text-center shadow-xl">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={32} />
            </div>
            <h2 className="text-2xl font-bold mb-2">Payment Successful</h2>
            <p className="text-gray-500 mb-6">Transaction completed successfully</p>
            
            <div className="bg-gray-50 p-4 rounded-lg mb-6 text-sm">
              <div className="flex justify-between mb-2">
                <span>Amount Paid</span>
                <span className="font-bold">${Number(selectedOrder.totalAmount).toFixed(2)}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span>Payment Method</span>
                <span className="capitalize">{paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span>Table</span>
                <span>{selectedOrder.table.tableNumber}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={closeReceipt}
                className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
              >
                <Printer size={18} /> Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
