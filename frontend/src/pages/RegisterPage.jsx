import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Lock, ArrowRight } from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
    role: 'student',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm_password) {
      showToast('Passwords do not match.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await register(form);
      if (res.success) {
        showToast('Account created successfully!', 'success');
        if (res.user.role === 'owner') navigate('/owner');
        else navigate('/home');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Registration failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7FC] flex flex-col justify-center items-center p-4 py-10">
      <div className="mb-6">
        <Logo to="/home" size="lg" />
      </div>

      <div className="bg-white rounded-3xl shadow-card border border-[#E6E6FA] max-w-md w-full p-8">
        <h1 className="text-2xl font-extrabold text-[#20002E] mb-1">Create Your Account</h1>
        <p className="text-sm text-[#888888] mb-6">Join HostelSaathi to discover &amp; book stays</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#20002E] mb-1.5">Full Name</label>
            <div className="flex items-center gap-2.5 bg-[#F8F7FC] border border-[#E6E6FA] rounded-2xl px-4 py-3">
              <User className="w-4 h-4 text-[#FF4B2B]" />
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="Aarav Sharma"
                className="bg-transparent w-full text-sm focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#20002E] mb-1.5">Email</label>
            <div className="flex items-center gap-2.5 bg-[#F8F7FC] border border-[#E6E6FA] rounded-2xl px-4 py-3">
              <Mail className="w-4 h-4 text-[#FF4B2B]" />
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="bg-transparent w-full text-sm focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#20002E] mb-1.5">Mobile Number</label>
            <div className="flex items-center gap-2.5 bg-[#F8F7FC] border border-[#E6E6FA] rounded-2xl px-4 py-3">
              <Phone className="w-4 h-4 text-[#FF4B2B]" />
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="9876543210"
                className="bg-transparent w-full text-sm focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#20002E] mb-1.5">I am a</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full bg-[#F8F7FC] border border-[#E6E6FA] rounded-2xl px-4 py-3 text-sm font-semibold text-[#20002E] focus:outline-none"
            >
              <option value="student">Student</option>
              <option value="professional">Working Professional</option>
              <option value="owner">Hostel Owner</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1.5">Password</label>
              <div className="flex items-center gap-2 bg-[#F8F7FC] border border-[#E6E6FA] rounded-2xl px-3.5 py-3">
                <Lock className="w-4 h-4 text-[#FF4B2B] shrink-0" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Min 6 chars"
                  className="bg-transparent w-full text-sm focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1.5">Confirm</label>
              <div className="flex items-center gap-2 bg-[#F8F7FC] border border-[#E6E6FA] rounded-2xl px-3.5 py-3">
                <Lock className="w-4 h-4 text-[#FF4B2B] shrink-0" />
                <input
                  type="password"
                  required
                  value={form.confirm_password}
                  onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
                  placeholder="Repeat"
                  className="bg-transparent w-full text-sm focus:outline-none"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-full bg-[#FF4B2B] hover:bg-[#e63e20] text-white font-bold text-sm shadow-orange-glow flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            {submitting ? 'Creating Account...' : 'Register'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#888888]">
          Already registered?{' '}
          <Link to="/login" className="text-[#FF4B2B] font-bold hover:underline">
            Login here
          </Link>
        </p>
      </div>
    </div>
  );
}
