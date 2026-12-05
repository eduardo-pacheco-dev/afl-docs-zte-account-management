import { useEffect, useState } from 'react';
import {
  InlineNotification,
  Modal,
  PasswordInput,
} from '@carbon/react';
import type { User } from '../types/user';
import { getErrorMessage } from '../api/types';

interface PasswordFormModalProps {
  open: boolean;
  user: User | null;
  onClose: () => void;
  onSubmit: (password: string) => Promise<void>;
}

interface PasswordFormErrors {
  password?: string;
  confirmation?: string;
}

export function PasswordFormModal({
  open,
  user,
  onClose,
  onSubmit,
}: PasswordFormModalProps) {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<PasswordFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    setPassword('');
    setConfirmation('');
    setErrors({});
    setSubmitError(null);
    setSubmitting(false);
  }, [open]);

  const handleSubmit = async () => {
    const nextErrors: PasswordFormErrors = {};

    if (!password) {
      nextErrors.password = 'Informe a nova senha.';
    } else if (password.length < 6) {
      nextErrors.password = 'A senha deve ter pelo menos 6 caracteres.';
    } else if (password.length > 64) {
      nextErrors.password = 'A senha deve ter no máximo 64 caracteres.';
    }

    if (!confirmation) {
      nextErrors.confirmation = 'Confirme a nova senha.';
    } else if (confirmation !== password) {
      nextErrors.confirmation = 'As senhas não conferem.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSubmitError(null);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      await onSubmit(password);
      onClose();
    } catch (error) {
      setSubmitError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const hasPassword = Boolean(user?.password);

  return (
    <Modal
      open={open}
      size="sm"
      modalLabel="Credenciais de acesso"
      modalHeading={hasPassword ? 'Alterar senha do usuário' : 'Definir senha do usuário'}
      primaryButtonText={submitting ? 'Salvando…' : 'Salvar senha'}
      secondaryButtonText="Cancelar"
      primaryButtonDisabled={submitting}
      preventCloseOnClickOutside
      onRequestClose={() => {
        if (!submitting) {
          onClose();
        }
      }}
      onRequestSubmit={handleSubmit}
    >
      <p className="modal-description">
        {hasPassword
          ? 'Defina uma nova senha de acesso para este usuário.'
          : 'Defina a senha de acesso deste usuário à plataforma.'}
      </p>

      <InlineNotification
        kind="warning"
        lowContrast
        hideCloseButton
        title="Armazenamento da senha"
        subtitle="A senha será gravada na planilha do Google Sheets. Restrinja o acesso à planilha e ao Web App."
        className="modal-notification"
      />

      {submitError ? (
        <InlineNotification
          kind="error"
          lowContrast
          hideCloseButton
          title="Não foi possível salvar a senha"
          subtitle={submitError}
          className="modal-notification"
        />
      ) : null}

      <div className="form-grid form-grid--single">
        <div className="form-field">
          <PasswordInput
            id="user-password"
            labelText="Nova senha"
            placeholder="Mínimo de 6 caracteres"
            helperText="A senha deve ter entre 6 e 64 caracteres."
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (errors.password) {
                setErrors((current) => ({
                  ...current,
                  password: undefined,
                }));
              }
            }}
            invalid={Boolean(errors.password)}
            invalidText={errors.password}
            showPasswordLabel="Mostrar senha"
            hidePasswordLabel="Ocultar senha"
            maxLength={64}
            required
          />
        </div>

        <div className="form-field">
          <PasswordInput
            id="user-password-confirmation"
            labelText="Confirmar nova senha"
            placeholder="Digite a senha novamente"
            value={confirmation}
            onChange={(event) => {
              setConfirmation(event.target.value);
              if (errors.confirmation) {
                setErrors((current) => ({
                  ...current,
                  confirmation: undefined,
                }));
              }
            }}
            invalid={Boolean(errors.confirmation)}
            invalidText={errors.confirmation}
            showPasswordLabel="Mostrar senha"
            hidePasswordLabel="Ocultar senha"
            maxLength={64}
            required
          />
        </div>
      </div>
    </Modal>
  );
}
