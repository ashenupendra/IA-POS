import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { Users, User, X } from 'lucide-react';
import { cn } from '../lib/utils';

interface Table {
  id: string;
  tableNumber: string;
  capacity: number;
  status: 'available' | 'occupied' | 'reserved' | 'cleaning';
  assignedWaiter?: {
    username: string;
  };
}

export default function Tables() {
  const { token } = useAuthStore();
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);

  const fetchTables = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/tables', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setTables(data);
    } catch (error) {
      console.error('Failed to fetch tables', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTables();
    const interval = setInterval(fetchTables, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, [token]);

  const updateStatus = async (status: string) => {
    if (!selectedTable) return;
    try {
      const res = await fetch(`http://localhost:3001/api/tables/${selectedTable.id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      
      if (res.ok) {
        setSelectedTable(null);
        fetchTables();
      }
    } catch (error) {
      console.error('Failed to update table status', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'bg-green-100 border-green-300 text-green-800';
      case 'occupied': return 'bg-red-100 border-red-300 text-red-800';
      case 'reserved': return 'bg-yellow-100 border-yellow-300 text-yellow-800';
      case 'cleaning': return 'bg-gray-100 border-gray-300 text-gray-800';
      default: return 'bg-white border-gray-200';
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Table Management</h1>
      
      <div className="flex gap-4 mb-6">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-green-500 rounded-full"></div>
          <span className="text-sm">Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-red-500 rounded-full"></div>
          <span className="text-sm">Occupied</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-yellow-500 rounded-full"></div>
          <span className="text-sm">Reserved</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-gray-500 rounded-full"></div>
          <span className="text-sm">Cleaning</span>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-10">Loading...</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {tables.map((table) => (
            <button
              key={table.id}
              onClick={() => setSelectedTable(table)}
              className={cn(
                "h-40 rounded-xl border-2 flex flex-col items-center justify-center p-4 transition-all hover:scale-105",
                getStatusColor(table.status)
              )}
            >
              <h3 className="text-2xl font-bold mb-2">{table.tableNumber}</h3>
              <div className="flex items-center gap-1 text-sm opacity-75 mb-1">
                <Users size={16} />
                <span>{table.capacity} Seats</span>
              </div>
              <div className="text-xs uppercase font-semibold tracking-wider">
                {table.status}
              </div>
              {table.assignedWaiter && (
                <div className="mt-2 flex items-center gap-1 text-xs bg-white/50 px-2 py-1 rounded-full">
                  <User size={12} />
                  {table.assignedWaiter.username}
                </div>
              )}
            </button>
          ))}
        </div>
      )}

      {selectedTable && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-sm">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Table {selectedTable.tableNumber}</h2>
              <button onClick={() => setSelectedTable(null)} className="text-gray-500 hover:text-black">
                <X size={24} />
              </button>
            </div>
            
            <p className="mb-4 text-gray-600">Current Status: <span className="font-semibold capitalize">{selectedTable.status}</span></p>
            
            <div className="space-y-2">
              <button
                onClick={() => updateStatus('available')}
                className="w-full p-3 text-left rounded-lg bg-green-50 text-green-700 hover:bg-green-100 border border-green-200"
              >
                Mark as Available
              </button>
              <button
                onClick={() => updateStatus('occupied')}
                className="w-full p-3 text-left rounded-lg bg-red-50 text-red-700 hover:bg-red-100 border border-red-200"
              >
                Mark as Occupied
              </button>
              <button
                onClick={() => updateStatus('reserved')}
                className="w-full p-3 text-left rounded-lg bg-yellow-50 text-yellow-700 hover:bg-yellow-100 border border-yellow-200"
              >
                Mark as Reserved
              </button>
              <button
                onClick={() => updateStatus('cleaning')}
                className="w-full p-3 text-left rounded-lg bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200"
              >
                Mark as Cleaning
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
