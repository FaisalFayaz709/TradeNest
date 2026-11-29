'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/admin-shell';
import { ModerationDirectory, DirectoryStatus, DirectoryAvatar, type DirectoryAction } from '@/components/admin/moderation-directory';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { apiCollection } from '@/lib/api-client';
import { moderateResource } from '@/lib/admin-moderation';
import type { UserProfile } from '@/lib/api-types';

export default function AdminUsersPage() {
  const [rows, setRows] = useState<UserProfile[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    try { setRows((await apiCollection<UserProfile>('admin/users?page=1&limit=100')).data); }
    catch (error) { setError(error instanceof Error ? error.message : 'Could not load users.'); }
  }, []);
  useEffect(() => {
    let active = true;

    void apiCollection<UserProfile>('admin/users?page=1&limit=100')
      .then((response) => {
        if (!active) return;
        setRows(response.data);
        setError(null);
      })
      .catch((value: unknown) => {
        if (!active) return;
        setError(
          value instanceof Error
            ? value.message
            : 'Could not load users.'
        );
        setRows([]);
      });

    return () => {
      active = false;
    };
  }, []);
  async function moderate(user: UserProfile, action: DirectoryAction, reason: string) {
    setError(null);
    if (action === 'delete') throw new Error('Deletion is not supported for this record.');
    const changed = await moderateResource<UserProfile>('users', user.id, action, reason);
    if (changed) await load();
  }
  return <AdminShell title="Users" description="Manage accounts with explicit, audited suspension and reactivation. Administrator accounts cannot be moderated here.">
    {error && <ErrorNotice message={error}/>}
    {!rows ? <LoadingState label="Loading users…"/> : <ModerationDirectory<UserProfile> rows={rows} onAction={moderate}

    noun="User" kind="users" name={row => row.name} id={row => row.id} status={row => row.status}
    searchText={row => `${row.name} ${row.email} ${row.id} ${row.role}`}
    identity={row => <div className="flex min-w-0 items-center gap-3"><DirectoryAvatar name={row.name}/><div className="min-w-0 break-words"><p className="font-semibold">{row.name}</p><p className="text-xs text-slate-500">{row.email}</p></div></div>}
    columns={[
      {label:'Role',render:row => row.role}, {label:'Status',render:row => <DirectoryStatus status={row.status}/>},
      {label:'Email verified',render:row => row.emailVerifiedAt ? 'Yes' : 'No'}, {label:'Joined',render:row => new Date(row.createdAt).toLocaleDateString()}
    ]}
    details={[
      {label:'User ID',render:row => row.id}, {label:'Role',render:row => row.role}, {label:'Email verified',render:row => row.emailVerifiedAt ? 'Yes' : 'No'},
      {label:'Joined',render:row => new Date(row.createdAt).toLocaleDateString()}, {label:'Updated',render:row => new Date(row.updatedAt).toLocaleDateString()}
    ]}
    filters={[
      {value:'all',label:'All accounts',matches:() => true}, {value:'buyers',label:'Buyers',matches:row => row.role === 'BUYER'}, {value:'sellers',label:'Sellers',matches:row => row.role === 'SELLER'},
      {value:'admins',label:'Admins',matches:row => row.role === 'ADMIN'}, {value:'active',label:'Active',matches:row => row.status === 'ACTIVE'}, {value:'suspended',label:'Suspended',matches:row => row.status === 'SUSPENDED'}, {value:'banned',label:'Banned',matches:row => row.status === 'BANNED'}
    ]}
    actions={row => row.role === 'ADMIN' ? [] : row.status === 'ACTIVE' ? ['suspend'] : row.status === 'SUSPENDED' ? ['reactivate'] : []}
    csv={{headings:['ID','Name','Email','Role','Status','Email verified','Joined'],row:row => [row.id,row.name,row.email,row.role,row.status,row.emailVerifiedAt ?? '',row.createdAt]}}
    />}
  </AdminShell>;
}
