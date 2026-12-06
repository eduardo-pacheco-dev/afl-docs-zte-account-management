import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Theme } from '@carbon/react';
import { AppHeader } from './components/AppHeader';
import { DeleteUserModal } from './components/DeleteUserModal';
import { Toasts } from './components/Toasts';
import { UserFormModal } from './components/UserFormModal';
import { useToasts } from './hooks/useToasts';
import { useUsers } from './hooks/useUsers';
import { UserDetailsPage } from './pages/UserDetailsPage';
import { UsersListPage } from './pages/UsersListPage';
import type {
  User,
  UserDocumentFile,
  UserInput,
  UserProject,
} from './types/user';
import { getErrorMessage } from './api/types';
import { downloadDocumentFile } from './utils/file';
import { toUserInput } from './utils/user';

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
    uploadDocument,
    getDocumentFile,
  } = useUsers();
  const { toasts, pushToast, dismissToast } = useToasts();
  const navigate = useNavigate();
  const location = useLocation();

  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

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

  const handleUpdateProjects = async (
    user: User,
    projects: UserProject[]
  ) => {
    await updateUser(user.id, { ...toUserInput(user), projects });
    pushToast(
      'success',
      'Projetos atualizados',
      `Os projetos de ${user.name} foram atualizados.`
    );
  };

  const handleUpdatePassword = async (user: User, password: string) => {
    await updateUser(user.id, { ...toUserInput(user), password });
    pushToast(
      'success',
      'Senha atualizada',
      `A senha de ${user.name} foi atualizada.`
    );
  };

  const handleDownloadDocument = async (documentFile: UserDocumentFile) => {
    try {
      const content = await getDocumentFile(documentFile.id);
      downloadDocumentFile(content);
    } catch (error) {
      pushToast(
        'error',
        'Não foi possível baixar o documento',
        getErrorMessage(error)
      );
    }
  };

  const handleDelete = async (user: User) => {
    await deleteUser(user.id);
    pushToast(
      'success',
      'Conta excluída',
      `A conta de ${user.name} foi removida da plataforma.`
    );

    if (location.pathname.startsWith('/usuarios/')) {
      navigate('/');
    }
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
          tabIndex={-1}
        >
          <Routes>
            <Route
              path="/"
              element={
                <UsersListPage
                  users={users}
                  loading={loading}
                  refreshing={refreshing}
                  loadError={loadError}
                  onRefresh={() => void refresh()}
                  onReload={() => void reload()}
                  onCreate={openCreate}
                  onEdit={openEdit}
                  onDelete={setDeletingUser}
                  onViewDetails={(user) => navigate(`/usuarios/${user.id}`)}
                />
              }
            />

            <Route
              path="/usuarios/:userId"
              element={
                <UserDetailsPage
                  users={users}
                  loading={loading}
                  loadError={loadError}
                  onBack={() => navigate('/')}
                  onReload={() => void reload()}
                  onEdit={openEdit}
                  onDelete={setDeletingUser}
                  onUpdateProjects={handleUpdateProjects}
                  onUpdatePassword={handleUpdatePassword}
                  onDownloadDocument={handleDownloadDocument}
                />
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </Theme>

      <UserFormModal
        open={formOpen}
        user={editingUser}
        users={users}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSave}
        onUploadDocument={uploadDocument}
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
