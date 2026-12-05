import { useState } from 'react';
import { InlineNotification, Modal } from '@carbon/react';
import type { UserProject } from '../types/user';
import { getErrorMessage } from '../api/types';

interface ProjectDeleteModalProps {
  project: UserProject | null;
  onClose: () => void;
  onConfirm: (project: UserProject) => Promise<void>;
}

export function ProjectDeleteModal({
  project,
  onClose,
  onConfirm,
}: ProjectDeleteModalProps) {
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (!project) {
      return;
    }

    setRemoving(true);
    setError(null);

    try {
      await onConfirm(project);
      onClose();
    } catch (confirmError) {
      setError(getErrorMessage(confirmError));
    } finally {
      setRemoving(false);
    }
  };

  const handleClose = () => {
    if (removing) {
      return;
    }

    setError(null);
    onClose();
  };

  return (
    <Modal
      open={Boolean(project)}
      danger
      alert
      size="sm"
      modalHeading="Remover projeto"
      primaryButtonText={removing ? 'Removendo…' : 'Remover'}
      secondaryButtonText="Cancelar"
      primaryButtonDisabled={removing}
      preventCloseOnClickOutside
      onRequestClose={handleClose}
      onRequestSubmit={handleConfirm}
    >
      <p className="modal-description">
        Tem certeza de que deseja remover o projeto{' '}
        <strong>{project?.name}</strong> deste usuário?
      </p>
      <p className="modal-description">
        O vínculo e a validade do cadastro no projeto serão excluídos. Esta ação
        não pode ser desfeita.
      </p>

      {error ? (
        <InlineNotification
          kind="error"
          lowContrast
          hideCloseButton
          title="Não foi possível remover o projeto"
          subtitle={error}
          className="modal-notification"
        />
      ) : null}
    </Modal>
  );
}
