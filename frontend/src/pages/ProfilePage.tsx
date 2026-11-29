import React, { useState, useEffect } from 'react';
import {
  User as UserIcon,
  Mail,
  Phone,
  Shield,
  Calendar,
  Edit3,
  Save,
  X,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Sparkles
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { useAuthStore } from '../store/useAuthStore';
import { api } from '../services/api';

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'
];

export const ProfilePage: React.FC = () => {
  const { user, updateUser } = useAuthStore();

  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [profilePicture, setProfilePicture] = useState(user?.profilePicture || '');

  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setEmail(user.email || '');
      setPhone(user.phone || '');
      setProfilePicture(user.profilePicture || '');
    }
  }, [user]);

  const handleCancel = () => {
    if (user) {
      setFullName(user.fullName || '');
      setEmail(user.email || '');
      setPhone(user.phone || '');
      setProfilePicture(user.profilePicture || '');
    }
    setIsEditing(false);
    setErrorMsg(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!fullName.trim() || fullName.trim().length < 2) {
      setErrorMsg('Full Name must be at least 2 characters long.');
      return;
    }

    if (email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        setErrorMsg('Please enter a valid email address.');
        return;
      }
    }

    setIsLoading(true);
    try {
      const res = await api.auth.updateProfile({
        fullName: fullName.trim(),
        email: email.trim() || null,
        phone: phone.trim() || null,
        profilePicture: profilePicture.trim() || null
      });

      updateUser(res.user);
      setSuccessMsg('Your profile has been successfully updated.');
      setIsEditing(false);
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update profile. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-200">
      {/* Page Title & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <UserIcon className="w-7 h-7 text-emerald-400" />
            User Account Profile
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage your personal credentials, contact details, and display preferences
          </p>
        </div>

        {!isEditing && (
          <Button
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-2"
          >
            <Edit3 className="w-4 h-4" />
            <span>Edit Profile</span>
          </Button>
        )}
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center gap-2.5 shadow-sm">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-center gap-2.5 shadow-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Profile Info Card */}
      <Card>
        <div className="flex flex-col md:flex-row gap-8 items-start">
          {/* Avatar & Role Preview Column */}
          <div className="flex flex-col items-center text-center w-full md:w-56 shrink-0 p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
            <div className="relative group w-28 h-28 rounded-full overflow-hidden border-2 border-emerald-500/40 bg-slate-800 flex items-center justify-center text-3xl font-bold text-emerald-400 shadow-md">
              {profilePicture ? (
                <img
                  src={profilePicture}
                  alt={fullName || user?.fullName}
                  className="w-full h-full object-cover"
                  onError={() => setProfilePicture('')}
                />
              ) : (
                <span>{(fullName || user?.fullName || 'U').charAt(0)}</span>
              )}
            </div>

            <h2 className="text-base font-bold text-white mt-3 truncate max-w-full">
              {user?.fullName}
            </h2>
            <p className="text-xs text-slate-400 font-mono">@{user?.username}</p>

            <div className="mt-3">
              <span className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border shadow-xs ${
                user?.role === 'admin'
                  ? 'bg-purple-500/15 text-purple-400 border-purple-500/30'
                  : user?.role === 'manager'
                  ? 'bg-blue-500/15 text-blue-400 border-blue-500/30'
                  : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
              }`}>
                {user?.role} Account
              </span>
            </div>

            {isEditing && (
              <div className="mt-4 w-full">
                <p className="text-[11px] font-semibold text-slate-400 mb-2">Preset Avatars</p>
                <div className="flex items-center justify-center gap-1.5 flex-wrap">
                  {PRESET_AVATARS.map((url, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setProfilePicture(url)}
                      className={`w-7 h-7 rounded-full overflow-hidden border-2 transition-all ${
                        profilePicture === url ? 'border-emerald-500 scale-110 shadow-sm' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={url} alt={`Avatar ${idx}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setProfilePicture('')}
                    className="text-[10px] text-slate-400 hover:text-slate-200 underline mt-1"
                  >
                    Reset Initials
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Details / Edit Form */}
          <div className="flex-1 w-full">
            {isEditing ? (
              <form onSubmit={handleSave} className="space-y-4">
                <div className="border-b border-slate-800 pb-3">
                  <h3 className="text-sm font-bold text-white">Edit Personal Information</h3>
                  <p className="text-xs text-slate-400">
                    Update your permitted account information below. Changes persist directly in the SQLite database.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      placeholder="e.g. System Administrator"
                      className="w-full px-3.5 py-2 text-sm bg-slate-900 border border-slate-750 rounded-xl text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  {/* Username (Protected) */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Username (System Locked)
                    </label>
                    <input
                      type="text"
                      value={user?.username || ''}
                      disabled
                      className="w-full px-3.5 py-2 text-sm bg-slate-950/60 border border-slate-800 rounded-xl text-slate-500 cursor-not-allowed"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@insightcart.local"
                      className="w-full px-3.5 py-2 text-sm bg-slate-900 border border-slate-750 rounded-xl text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2 text-sm bg-slate-900 border border-slate-750 rounded-xl text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  {/* Profile Picture URL */}
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Custom Profile Image URL
                    </label>
                    <input
                      type="url"
                      value={profilePicture}
                      onChange={(e) => setProfilePicture(e.target.value)}
                      placeholder="https://example.com/avatar.png"
                      className="w-full px-3.5 py-2 text-sm bg-slate-900 border border-slate-750 rounded-xl text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {/* Role Warning / Security Note */}
                <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400 text-xs flex items-center gap-2">
                  <Shield className="w-4 h-4 shrink-0" />
                  <span>
                    Administrative role ({user?.role}) is locked and protected under security policy.
                  </span>
                </div>

                {/* Form Buttons */}
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleCancel}
                    disabled={isLoading}
                  >
                    <X className="w-4 h-4 mr-1.5" />
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    isLoading={isLoading}
                    className="flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    Save Changes
                  </Button>
                </div>
              </form>
            ) : (
              <div className="space-y-6">
                <div className="border-b border-slate-800 pb-3">
                  <h3 className="text-sm font-bold text-white">Account Details</h3>
                  <p className="text-xs text-slate-400">
                    Verified information associated with your InsightCart account
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
                  {/* Full Name */}
                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-400 flex items-center gap-1.5 font-medium mb-1">
                      <UserIcon className="w-3.5 h-3.5 text-emerald-400" /> Full Name
                    </span>
                    <p className="text-sm font-bold text-white">{user?.fullName || 'Not provided'}</p>
                  </div>

                  {/* Username */}
                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-400 flex items-center gap-1.5 font-medium mb-1">
                      <KeyRound className="w-3.5 h-3.5 text-indigo-400" /> Username
                    </span>
                    <p className="text-sm font-bold text-white font-mono">{user?.username}</p>
                  </div>

                  {/* Email */}
                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-400 flex items-center gap-1.5 font-medium mb-1">
                      <Mail className="w-3.5 h-3.5 text-blue-400" /> Email Address
                    </span>
                    <p className="text-sm font-bold text-white truncate">
                      {user?.email || 'admin@insightcart.local'}
                    </p>
                  </div>

                  {/* Phone */}
                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-400 flex items-center gap-1.5 font-medium mb-1">
                      <Phone className="w-3.5 h-3.5 text-amber-400" /> Phone Number
                    </span>
                    <p className="text-sm font-bold text-white font-mono">
                      {user?.phone || '+91 98765 43210'}
                    </p>
                  </div>

                  {/* Role */}
                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-400 flex items-center gap-1.5 font-medium mb-1">
                      <Shield className="w-3.5 h-3.5 text-purple-400" /> System Role
                    </span>
                    <p className="text-sm font-bold text-white uppercase">{user?.role}</p>
                  </div>

                  {/* Creation Date */}
                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-400 flex items-center gap-1.5 font-medium mb-1">
                      <Calendar className="w-3.5 h-3.5 text-rose-400" /> Account Created
                    </span>
                    <p className="text-sm font-bold text-white">
                      {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Active System Account'}
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-slate-200">InsightCart Security Clearance</p>
                    <p className="text-[11px] text-slate-400">
                      Encrypted local SQLite storage with role-based JWT session enforcement.
                    </p>
                  </div>
                  <Badge variant="emerald">Secured</Badge>
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};
