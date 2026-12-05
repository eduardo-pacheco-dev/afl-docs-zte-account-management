import { useEffect, useMemo, useState } from 'react';
import { Button, InlineNotification, Theme } from '@carbon/react';
import { AppHeader } from './components/AppHeader';
import { DeleteUserModal } from './components/DeleteUserModal';
import { PageHeader } from './components/PageHeader';
import { StatsTiles } from './components/StatsTiles';
import { Toasts } from './components/Toasts';
import { UserFormModal } from './components/UserFormModal';
import { UsersTable } from './components/UsersTable';
import { useToasts } from './hooks/useToasts';
import { useUsers } from './hooks/useUsers';
import { isMockMode } from './config';
import { computeStats, filterUsers } from './utils/user';
import type {
  RoleFilter,
  StatusFilter,
  User,
  UserInput,
} from './types/user';

export default function App() {
  const {
    users,
    loading,
    refreshing,
    loadError,
    refresh,
    reload,
    createUser,
    updateUser,
    deleteUser,
  } = useUsers();
  const { toasts, pushToast, dismissToast } = useToasts();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);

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

  const openCreate = () => {
    setEditingUser(null);
    setFormOpen(true);
  };

  const openEdit = (user: User) => {
    setEditingUser(user);
    setFormOpen(true);
  };

  const handleSave = async (input: UserInput) => {
    if (editingUser) {
      await updateUser(editingUser.id, input);
      pushToast(
        'success',
        'Conta atualizada',
        `Os dados de ${input.name} foram atualizados.`
      );
      return;
    }

    await createUser(input);
    pushToast(
      'success',
      'Conta criada',
      `${input.name} agora pode acessar a plataforma ZTE.`
    );
  };

  const handleDelete = async (user: User) => {
    await deleteUser(user.id);
    pushToast(
      'success',
      'Conta excluída',
      `A conta de ${user.name} foi removida da plataforma.`
    );
  };

  return (
    <div className="app-shell">
      <AppHeader
        refreshing={refreshing}
        onRefresh={() => void refresh()}
        onCreate={openCreate}
      />

      <Theme theme="g10">
        <main
          id="main-content"
          className="app-main"
          aria-busy={loading || refreshing}
        >
          <div className="page-shell">
            <PageHeader isMockMode={isMockMode} onCreate={openCreate} />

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
                <Button kind="ghost" size="sm" onClick={() => void reload()}>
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
              onRefresh={() => void refresh()}
              onCreate={openCreate}
              onEdit={openEdit}
              onDelete={setDeletingUser}
            />
          </div>
        </main>
      </Theme>

      <UserFormModal
        open={formOpen}
        user={editingUser}
        users={users}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSave}
      />

      <DeleteUserModal
        user={deletingUser}
        onClose={() => setDeletingUser(null)}
        onConfirm={handleDelete}
      />

      <Toasts toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
