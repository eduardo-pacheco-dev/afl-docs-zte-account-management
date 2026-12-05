import { useState } from 'react';
import { InlineNotification, Modal } from '@carbon/react';
import type { User } from '../types/user';
import { getErrorMessage } from '../api/types';

interface DeleteUserModalProps {
  user: User | null;
  onClose: () => void;
  onConfirm: (user: User) => Promise<void>;
}

export function DeleteUserModal({
  user,
  onClose,
  onConfirm,
}: DeleteUserModalProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (!user) {
      return;
    }

    setDeleting(true);
    setError(null);

    try {
      await onConfirm(user);
      onClose();
    } catch (confirmError) {
      setError(getErrorMessage(confirmError));
    } finally {
      setDeleting(false);
    }
  };

  const handleClose = () => {
    if (deleting) {
      return;
    }

    setError(null);
    onClose();
  };

  return (
    <Modal
      open={Boolean(user)}
      danger
      alert
      size="sm"
      modalHeading="Excluir conta de usuário"
      primaryButtonText={deleting ? 'Excluindo…' : 'Excluir'}
      secondaryButtonText="Cancelar"
      primaryButtonDisabled={deleting}
      preventCloseOnClickOutside
      onRequestClose={handleClose}
      onRequestSubmit={handleConfirm}
    >
      <p className="modal-description">
        Tem certeza de que deseja excluir a conta de{' '}
        <strong>{user?.name}</strong> ({user?.username})?
      </p>
      <p className="modal-description">
        O acesso deste usuário à plataforma será removido permanentemente. Esta
        ação não pode ser desfeita.
      </p>

      {error ? (
        <InlineNotification
          kind="error"
          lowContrast
          hideCloseButton
          title="Não foi possível excluir"
          subtitle={error}
          className="modal-notification"
        />
      ) : null}
    </Modal>
  );
}
