'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import {
  ALL_PERMISSIONS_TRUE,
  DEFAULT_STORE_ADMIN_PERMISSIONS,
  PERMISSION_LABELS,
  type AdminPermissionsDto,
  type AdminRole,
  type AuthUserDto,
} from '@pachyauri/types';
import { Pencil, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';

interface UserFormState {
  id?: string;
  name: string;
  email: string;
  password: string;
  role: AdminRole;
  isActive: boolean;
  permissions: AdminPermissionsDto;
}

const EMPTY_USER_FORM: UserFormState = {
  name: '',
  email: '',
  password: '',
  role: 'STORE_ADMIN',
  isActive: true,
  permissions: { ...DEFAULT_STORE_ADMIN_PERMISSIONS },
};

export default function AdminUsersPage() {
  const router = useRouter();
  const toast = useAdminToast();
  const [users, setUsers] = useState<AuthUserDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<UserFormState>(EMPTY_USER_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminFetch<AuthUserDto[]>('/admin/users');
      setUsers(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Superadmin access required to manage admin users.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setForm({
      ...EMPTY_USER_FORM,
      permissions: { ...DEFAULT_STORE_ADMIN_PERMISSIONS },
    });
    setFormError(null);
    setShowModal(true);
  };

  const openEdit = (u: AuthUserDto) => {
    setForm({
      id: u.id,
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
      isActive: u.isActive,
      permissions: { ...DEFAULT_STORE_ADMIN_PERMISSIONS, ...u.permissions },
    });
    setFormError(null);
    setShowModal(true);
  };

  const togglePerm = (key: keyof AdminPermissionsDto) => {
    setForm((prev) => ({
      ...prev,
      permissions: { ...prev.permissions, [key]: !prev.permissions[key] },
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      if (form.id) {
        const body: Record<string, unknown> = {
          name: form.name.trim(),
          role: form.role,
          isActive: form.isActive,
          permissions:
            form.role === 'SUPERADMIN' ? ALL_PERMISSIONS_TRUE : form.permissions,
        };
        if (form.password.trim()) body.password = form.password.trim();
        await adminFetch(`/admin/users/${form.id}`, {
          method: 'PATCH',
          body: JSON.stringify(body),
        });
      } else {
        if (form.password.trim().length < 6) {
          setFormError('Password must be at least 6 characters.');
          setSaving(false);
          return;
        }
        await adminFetch('/admin/users', {
          method: 'POST',
          body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim(),
            password: form.password.trim(),
            role: form.role,
            isActive: form.isActive,
            permissions:
              form.role === 'SUPERADMIN' ? ALL_PERMISSIONS_TRUE : form.permissions,
          }),
        });
      }
      setShowModal(false);
      toast.success(form.id ? 'Admin account updated.' : 'Admin account created.');
      await load();
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Save failed';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (u: AuthUserDto) => {
    if (!confirm(`Delete admin account "${u.email}"?`)) return;
    try {
      await adminFetch(`/admin/users/${u.id}`, { method: 'DELETE' });
      setUsers((prev) => prev.filter((item) => item.id !== u.id));
      toast.success(`Deleted "${u.email}".`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-border pb-5">
        <div>
          <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-brand">
            <ShieldCheck className="h-3.5 w-3.5" /> Superadmin Control
          </p>
          <h1 className="mt-1 font-serif text-3xl font-normal text-espresso sm:text-4xl">
            Admin Users &amp; Access Control
          </h1>
          <p className="mt-1 text-xs text-stone-muted">
            Superadmins have full website control. Create Store Admins and choose exactly which sections they can access.
          </p>
        </div>

        {!error ? (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 bg-brand px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-ivory hover:bg-brand-dark"
          >
            <Plus className="h-4 w-4" /> Add Admin User
          </button>
        ) : null}
      </div>

      {error ? (
        <div className="border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {error}
        </div>
      ) : loading ? (
        <p className="text-sm text-stone-muted">Loading admin users...</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {users.map((u) => {
            const grantedCount =
              u.role === 'SUPERADMIN'
                ? PERMISSION_LABELS.length
                : PERMISSION_LABELS.filter((p) => u.permissions?.[p.key]).length;
            return (
              <div
                key={u.id}
                className="border border-stone-border bg-white p-5 text-xs shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-serif text-2xl text-espresso">{u.name}</h2>
                      <span
                        className={`px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${
                          u.role === 'SUPERADMIN'
                            ? 'bg-brand text-ivory'
                            : 'bg-stone-linen text-espresso'
                        }`}
                      >
                        {u.role === 'SUPERADMIN' ? 'Superadmin' : 'Store Admin'}
                      </span>
                      {!u.isActive ? (
                        <span className="bg-red-100 px-2 py-0.5 text-[9px] font-semibold uppercase text-red-800">
                          Disabled
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-stone-muted">{u.email}</p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(u)}
                      className="p-1.5 text-stone-muted hover:text-brand"
                      title="Edit permissions"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(u)}
                      className="p-1.5 text-stone-muted hover:text-red-700"
                      title="Delete user"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 border-t border-stone-border/70 pt-3">
                  <p className="mb-2 text-[10px] uppercase tracking-wider text-stone-muted">
                    Access ({grantedCount} / {PERMISSION_LABELS.length} modules)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {u.role === 'SUPERADMIN' ? (
                      <span className="bg-emerald-50 px-2 py-0.5 text-[10px] text-emerald-800">
                        Full Access to Everything + User Management
                      </span>
                    ) : (
                      PERMISSION_LABELS.map((perm) => {
                        const enabled = Boolean(u.permissions?.[perm.key]);
                        return (
                          <span
                            key={perm.key}
                            className={`border px-2 py-0.5 text-[10px] ${
                              enabled
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                : 'border-stone-border bg-ivory/60 text-stone-muted line-through'
                            }`}
                          >
                            {perm.label}
                          </span>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-deep/70 p-4">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto border border-stone-border bg-ivory p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-border pb-3">
              <h2 className="font-serif text-3xl text-espresso">
                {form.id ? 'Edit Admin User' : 'New Admin User'}
              </h2>
              <button type="button" onClick={() => setShowModal(false)}>
                <X className="h-5 w-5 text-stone-muted" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                    Full Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="mt-1 w-full border border-stone-border bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    disabled={Boolean(form.id)}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="mt-1 w-full border border-stone-border bg-white px-3 py-2 disabled:bg-stone-100"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                    {form.id ? 'New Password (optional)' : 'Password *'}
                  </label>
                  <input
                    type="password"
                    required={!form.id}
                    placeholder={form.id ? 'Leave blank to keep current' : 'Min 6 chars'}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="mt-1 w-full border border-stone-border bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                    Role
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) =>
                      setForm({ ...form, role: e.target.value as AdminRole })
                    }
                    className="mt-1 w-full border border-stone-border bg-white px-3 py-2"
                  >
                    <option value="STORE_ADMIN">Store Admin (Custom Access)</option>
                    <option value="SUPERADMIN">Superadmin (Full Access)</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
                <span>Account is Active (uncheck to immediately revoke login)</span>
              </label>

              {form.role === 'STORE_ADMIN' ? (
                <div className="border border-stone-border bg-white p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-brand">
                      Customize Store Admin Permissions
                    </p>
                    <div className="flex gap-2 text-[10px]">
                      <button
                        type="button"
                        onClick={() =>
                          setForm({ ...form, permissions: { ...ALL_PERMISSIONS_TRUE } })
                        }
                        className="text-brand hover:underline"
                      >
                        Select all
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            permissions: {
                              viewDashboard: false,
                              manageProducts: false,
                              manageCollections: false,
                              manageEnquiries: false,
                              managePages: false,
                              manageSubscribers: false,
                              manageSettings: false,
                              uploadMedia: false,
                            },
                          })
                        }
                        className="text-stone-muted hover:underline"
                      >
                        Clear all
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    {PERMISSION_LABELS.map((perm) => (
                      <label
                        key={perm.key}
                        className="flex cursor-pointer items-start gap-2.5 border border-stone-border/60 p-2.5 hover:bg-ivory/60"
                      >
                        <input
                          type="checkbox"
                          className="mt-0.5"
                          checked={Boolean(form.permissions[perm.key])}
                          onChange={() => togglePerm(perm.key)}
                        />
                        <span>
                          <strong className="block text-espresso">{perm.label}</strong>
                          <span className="text-[11px] text-stone-muted">
                            {perm.description}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="border border-emerald-200 bg-emerald-50 p-3 text-emerald-800">
                  Superadmins automatically have unrestricted access to every section and can manage other admin accounts.
                </p>
              )}

              {formError ? <p className="text-brand">{formError}</p> : null}

              <div className="flex justify-end gap-3 border-t border-stone-border pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="border border-stone-border px-4 py-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-brand px-6 py-2 uppercase tracking-wider text-ivory hover:bg-brand-dark disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Admin User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
