import { useEffect, useMemo, useState } from 'react';
import {
  DatePicker,
  DatePickerInput,
  InlineNotification,
  Modal,
  TextInput,
} from '@carbon/react';
import type { UserProject } from '../types/user';
import { getErrorMessage } from '../api/types';
import { parseDateOnly, toIsoDateOnly } from '../utils/user';

interface ProjectFormModalProps {
  open: boolean;
  project: UserProject | null;
  onClose: () => void;
  onSubmit: (project: UserProject) => Promise<void>;
}

interface ProjectFormErrors {
  name?: string;
  validUntil?: string;
}

function createProjectId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }

  return `project-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function ProjectFormModal({
  open,
  project,
  onClose,
  onSubmit,
}: ProjectFormModalProps) {
  const [name, setName] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [errors, setErrors] = useState<ProjectFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validityValue = useMemo(
    () => parseDateOnly(validUntil),
    [validUntil]
  );

  useEffect(() => {
    if (!open) {
      return;
    }

    setName(project?.name ?? '');
    setValidUntil(project?.validUntil ?? '');
    setErrors({});
    setSubmitError(null);
    setSubmitting(false);
  }, [open, project]);

  const handleSubmit = async () => {
    const nextErrors: ProjectFormErrors = {};
    const normalizedName = name.trim();

    if (!normalizedName) {
      nextErrors.name = 'Informe o nome do projeto.';
    } else if (normalizedName.length < 2) {
      nextErrors.name = 'O nome do projeto deve ter pelo menos 2 caracteres.';
    } else if (normalizedName.length > 120) {
      nextErrors.name = 'O nome do projeto deve ter no máximo 120 caracteres.';
    }

    if (!validUntil) {
      nextErrors.validUntil = 'Informe a validade do cadastro no projeto.';
    } else if (!parseDateOnly(validUntil)) {
      nextErrors.validUntil = 'Informe uma data de validade válida.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSubmitError(null);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      await onSubmit({
        id: project?.id ?? createProjectId(),
        name: normalizedName,
        validUntil,
      });
      onClose();
    } catch (error) {
      setSubmitError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      size="sm"
      modalLabel="Projetos do usuário"
      modalHeading={project ? 'Editar projeto' : 'Adicionar projeto'}
      primaryButtonText={submitting ? 'Salvando…' : 'Salvar'}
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
        Informe o projeto em que o usuário está inscrito e até quando o cadastro
        é válido.
      </p>

      {submitError ? (
        <InlineNotification
          kind="error"
          lowContrast
          hideCloseButton
          title="Não foi possível salvar o projeto"
          subtitle={submitError}
          className="modal-notification"
        />
      ) : null}

      <div className="form-grid form-grid--single">
        <div className="form-field">
          <TextInput
            id="project-name"
            labelText="Nome do projeto"
            placeholder="Ex.: Expansão 5G — São Paulo"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (errors.name) {
                setErrors((current) => ({ ...current, name: undefined }));
              }
            }}
            invalid={Boolean(errors.name)}
            invalidText={errors.name}
            maxLength={120}
            required
          />
        </div>

        <div className="form-field">
          <DatePicker
            datePickerType="single"
            dateFormat="d/m/Y"
            locale="pt"
            value={validityValue}
            onChange={(dates) => {
              setValidUntil(dates[0] ? toIsoDateOnly(dates[0]) : '');
              if (errors.validUntil) {
                setErrors((current) => ({
                  ...current,
                  validUntil: undefined,
                }));
              }
            }}
          >
            <DatePickerInput
              id="project-valid-until"
              labelText="Validade do cadastro no projeto"
              placeholder="dd/mm/aaaa"
              invalid={Boolean(errors.validUntil)}
              invalidText={errors.validUntil}
            />
          </DatePicker>
        </div>
      </div>
    </Modal>
  );
}
