import { useEffect, useMemo, useState } from 'react';
import { Button, InlineNotification } from '@carbon/react';
import { PageHeader } from '../components/PageHeader';
import { StatsTiles } from '../components/StatsTiles';
import { UsersTable } from '../components/UsersTable';
import { isMockMode } from '../config';
import type { RoleFilter, StatusFilter, User } from '../types/user';
import { computeStats, filterUsers } from '../utils/user';

interface UsersListPageProps {
  users: User[];
  loading: boolean;
  refreshing: boolean;
  loadError: string | null;
  onRefresh: () => void;
  onReload: () => void;
  onCreate: () => void;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  onViewDetails: (user: User) => void;
}

export function UsersListPage({
  users,
  loading,
  refreshing,
  loadError,
  onRefresh,
  onReload,
  onCreate,
  onEdit,
  onDelete,
  onViewDetails,
}: UsersListPageProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filteredUsers = useMemo(
    () => filterUsers(users, search, statusFilter, roleFilter),
    [users, search, statusFilter, roleFilter]
  );

  const stats = useMemo(() => computeStats(users), [users]);

  const pageCount = Math.max(1, Math.ceil(filteredUsers.length / pageSize));

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, roleFilter, pageSize]);

  useEffect(() => {
    setPage((current) => Math.min(current, pageCount));
  }, [pageCount]);

  return (
    <div className="page-shell">
      <PageHeader isMockMode={isMockMode} onCreate={onCreate} />

      <StatsTiles stats={stats} loading={loading} />

      {loadError ? (
        <div className="load-error">
          <InlineNotification
            kind="error"
            lowContrast
            hideCloseButton
            title="Não foi possível carregar as contas"
            subtitle={loadError}
          />
          <Button kind="ghost" size="sm" onClick={onReload}>
            Tentar novamente
          </Button>
        </div>
      ) : null}

      <UsersTable
        users={filteredUsers}
        totalUsers={users.length}
        search={search}
        statusFilter={statusFilter}
        roleFilter={roleFilter}
        page={page}
        pageSize={pageSize}
        loading={loading}
        refreshing={refreshing}
        onSearchChange={setSearch}
        onStatusChange={setStatusFilter}
        onRoleChange={setRoleFilter}
        onPageChange={(nextPage, nextPageSize) => {
          setPage(nextPage);
          setPageSize(nextPageSize);
        }}
        onRefresh={onRefresh}
        onCreate={onCreate}
        onEdit={onEdit}
        onDelete={onDelete}
        onViewDetails={onViewDetails}
      />
    </div>
  );
}
