import React, { useState, useEffect, useCallback } from 'react';
import { Trash2 } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { isAdminUser } from '../utils/authorization';

export default function AdminUsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/users.php');
      if (res.data.success) setUsers(res.data.users || []);
    } catch {
      showToast('Failed to load users.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleRoleChange = async (userId, role) => {
    try {
      await api.post('/admin/users.php', { action: 'role', user_id: userId, role });
      showToast('Role updated.', 'success');
      loadUsers();
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed.', 'error');
    }
  };

  const handleDelete = async (userId) => {
    if (!window.confirm('Delete this user?')) return;
    try {
      await api.post('/admin/users.php', { action: 'delete', user_id: userId });
      showToast('User removed.', 'info');
      loadUsers();
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed.', 'error');
    }
  };

  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#20002E] mb-6">Manage Users</h1>
        {loading ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-[#E6E6FA] text-[#888888] animate-pulse">
            Loading users...
          </div>
        ) : users.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-[#E6E6FA] text-[#888888]">
            No users found.
          </div>
        ) : (
        <div className="bg-white rounded-3xl border border-[#E6E6FA] shadow-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8F7FC] text-xs uppercase text-[#888888]">
              <tr>
                <th className="p-4">Name</th>
                <th className="p-4">Email</th>
                <th className="p-4">Phone</th>
                <th className="p-4">Role</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F8F7FC]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="p-4 font-bold text-[#20002E]">{u.full_name}</td>
                  <td className="p-4 text-[#333333]">{u.email}</td>
                  <td className="p-4 text-[#888888]">{u.phone}</td>
                  <td className="p-4">
                    <select
                      value={u.role}
                      disabled={isAdminUser(u)}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      className="rounded-xl bg-[#F8F7FC] border border-[#E6E6FA] px-2.5 py-1 text-xs font-bold"
                    >
                      <option value="student">student</option>
                      <option value="professional">professional</option>
                      <option value="owner">owner</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="p-4 text-right">
                    {!isAdminUser(u) && (
                      <button
                        onClick={() => handleDelete(u.id)}
                        className="p-2 rounded-full bg-red-50 text-red-600 hover:bg-red-100"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </div>
    </MainLayout>
  );
}
