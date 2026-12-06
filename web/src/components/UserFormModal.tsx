import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import {
  DatePicker,
  DatePickerInput,
  FileUploaderDropContainer,
  FileUploaderItem,
  InlineNotification,
  Modal,
  ProgressIndicator,
  ProgressStep,
  Select,
  SelectItem,
  TextArea,
  TextInput,
} from '@carbon/react';
import type { User, UserDocumentFile, UserInput } from '../types/user';
import { USER_ROLES, USER_STATUSES } from '../types/user';
import { getErrorMessage } from '../api/types';
import {
  formatFileSize,
  IDENTITY_DOCUMENT_ACCEPT,
  MAX_IDENTITY_DOCUMENT_BYTES,
  validateIdentityDocument,
} from '../utils/file';
import {
  emptyUserInput,
  formatCpf,
  formatZipCode,
  parseDateOnly,
  toIsoDateOnly,
  toUserInput,
  validateUserInput,
  type UserFormErrors,
} from '../utils/user';

const MAX_BIRTH_DATE = new Date();

type TextField =
  | 'name'
  | 'cpf'
  | 'rg'
  | 'birthDate'
  | 'motherName'
  | 'email'
  | 'phone'
  | 'address'
  | 'zipCode'
  | 'document'
  | 'username';

const STEPS = [
  {
    label: 'Dados pessoais',
    description:
      'Informe a identificação, a filiação e a data de nascimento do usuário.',
  },
  {
    label: 'Contato',
    description: 'Informe os meios de contato e o endereço completo.',
  },
  {
    label: 'Acesso',
    description:
      'Informe o documento, o login e as permissões de acesso à plataforma.',
  },
] as const;

const STEP_FIELDS: Array<Array<keyof UserInput>> = [
  ['name', 'cpf', 'rg', 'birthDate', 'motherName'],
  ['phone', 'email', 'address', 'zipCode'],
  ['document', 'username', 'role', 'status'],
];

const LAST_STEP = STEPS.length - 1;

interface UserFormModalProps {
  open: boolean;
  user: User | null;
  users: User[];
  onClose: () => void;
  onSubmit: (input: UserInput) => Promise<void>;
  onUploadDocument: (file: File) => Promise<UserDocumentFile>;
}

export function UserFormModal({
  open,
  user,
  users,
  onClose,
  onSubmit,
  onUploadDocument,
}: UserFormModalProps) {
  const [values, setValues] = useState<UserInput>(emptyUserInput);
  const [errors, setErrors] = useState<UserFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [documentFile, setDocumentFile] = useState<UserDocumentFile | null>(
    null
  );
  const [pendingDocument, setPendingDocument] = useState<File | null>(null);
  const [documentError, setDocumentError] = useState<string | null>(null);
  const [uploaderKey, setUploaderKey] = useState(0);
  const stepTopRef = useRef<HTMLDivElement>(null);

  const birthDateValue = useMemo(
    () => parseDateOnly(values.birthDate),
    [values.birthDate]
  );

  const isLastStep = currentStep === LAST_STEP;

  useEffect(() => {
    if (!open) {
      return;
    }

    setValues(user ? toUserInput(user) : emptyUserInput());
    setErrors({});
    setSubmitError(null);
    setSubmitting(false);
    setCurrentStep(0);
    setDocumentFile(user?.documentFile ?? null);
    setPendingDocument(null);
    setDocumentError(null);
    setUploaderKey((key) => key + 1);
  }, [open, user]);

  useEffect(() => {
    const content = stepTopRef.current?.closest('.cds--modal-content');

    if (content instanceof HTMLElement) {
      content.scrollTo({ top: 0 });
    }
  }, [currentStep]);

  const clearFieldError = (field: keyof UserInput) => {
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
  };

  const updateText = (field: TextField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    clearFieldError(field);
  };

  const handleTextChange =
    (field: TextField) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      updateText(field, event.target.value);
    };

  const updateSelect = (field: 'role' | 'status', value: string) => {
    setValues((current) => ({ ...current, [field]: value } as UserInput));
    clearFieldError(field);
  };

  const normalizeValues = (): UserInput => ({
    ...values,
    name: values.name.trim(),
    cpf: formatCpf(values.cpf),
    rg: values.rg.trim(),
    birthDate: values.birthDate,
    motherName: values.motherName.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    address: values.address.trim(),
    zipCode: formatZipCode(values.zipCode),
    document: values.document.trim(),
    username: values.username.trim(),
    documentFile,
  });

  const validateCurrentStep = (normalized: UserInput) => {
    const allErrors = validateUserInput(normalized, users, user?.id ?? null);
    const stepErrors: UserFormErrors = {};

    for (const field of STEP_FIELDS[currentStep]) {
      if (allErrors[field]) {
        stepErrors[field] = allErrors[field];
      }
    }

    return stepErrors;
  };

  const goToPreviousStep = () => {
    if (submitting) {
      return;
    }

    if (currentStep === 0) {
      onClose();
      return;
    }

    setSubmitError(null);
    setCurrentStep((step) => Math.max(0, step - 1));
  };

  const handleSubmit = async () => {
    const normalized = normalizeValues();

    if (currentStep < LAST_STEP) {
      const stepErrors = validateCurrentStep(normalized);

      if (Object.keys(stepErrors).length > 0) {
        setErrors(stepErrors);
        setSubmitError(null);
        return;
      }

      setErrors({});
      setSubmitError(null);
      setCurrentStep((step) => step + 1);
      return;
    }

    const allErrors = validateUserInput(normalized, users, user?.id ?? null);

    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      setSubmitError(null);

      const firstInvalidStep = STEP_FIELDS.findIndex((fields) =>
        fields.some((field) => allErrors[field])
      );

      if (firstInvalidStep >= 0 && firstInvalidStep !== currentStep) {
        setCurrentStep(firstInvalidStep);
      }

      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      let uploadedDocument = documentFile;

      if (pendingDocument) {
        uploadedDocument = await onUploadDocument(pendingDocument);
      }

      await onSubmit({
        ...normalized,
        documentFile: uploadedDocument,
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
      size="lg"
      modalLabel="Contas da plataforma ZTE"
      modalHeading={user ? 'Editar conta de usuário' : 'Nova conta de usuário'}
      primaryButtonText={
        isLastStep ? (submitting ? 'Salvando…' : 'Salvar') : 'Próximo'
      }
      secondaryButtonText={currentStep === 0 ? 'Cancelar' : 'Voltar'}
      primaryButtonDisabled={submitting}
      preventCloseOnClickOutside
      hasScrollingContent
      onRequestClose={() => {
        if (!submitting) {
          onClose();
        }
      }}
      onSecondarySubmit={goToPreviousStep}
      onRequestSubmit={handleSubmit}
    >
      <div ref={stepTopRef} aria-hidden="true" />

      <ProgressIndicator
        className="user-form-steps"
        currentIndex={currentStep}
        spaceEqually
        onChange={(step) => {
          if (submitting || step >= currentStep) {
            return;
          }

          setSubmitError(null);
          setCurrentStep(step);
        }}
      >
        {STEPS.map((step, index) => (
          <ProgressStep
            key={step.label}
            label={step.label}
            index={index}
            current={index === currentStep}
            complete={index < currentStep}
            disabled={index > currentStep}
          />
        ))}
      </ProgressIndicator>

      <p className="modal-description">{STEPS[currentStep].description}</p>

      {submitError ? (
        <InlineNotification
          kind="error"
          lowContrast
          hideCloseButton
          title="Não foi possível salvar"
          subtitle={submitError}
          className="modal-notification"
        />
      ) : null}

      {currentStep === 0 ? (
        <div className="form-grid">
          <div className="form-field form-field--full">
            <TextInput
              id="user-name"
              labelText="Nome completo"
              placeholder="Ex.: Ana Beatriz Souza"
              value={values.name}
              onChange={handleTextChange('name')}
              invalid={Boolean(errors.name)}
              invalidText={errors.name}
              maxLength={120}
              required
            />
          </div>

          <div className="form-field">
            <TextInput
              id="user-cpf"
              labelText="CPF"
              placeholder="000.000.000-00"
              value={values.cpf}
              onChange={(event) =>
                updateText('cpf', formatCpf(event.target.value))
              }
              invalid={Boolean(errors.cpf)}
              invalidText={errors.cpf}
              maxLength={14}
              required
            />
          </div>

          <div className="form-field">
            <TextInput
              id="user-rg"
              labelText="RG"
              placeholder="Ex.: 12.345.678-9 SSP/SP"
              value={values.rg}
              onChange={handleTextChange('rg')}
              invalid={Boolean(errors.rg)}
              invalidText={errors.rg}
              maxLength={30}
              required
            />
          </div>

          <div className="form-field">
            <DatePicker
              datePickerType="single"
              dateFormat="d/m/Y"
              locale="pt"
              maxDate={MAX_BIRTH_DATE}
              value={birthDateValue}
              onChange={(dates) => {
                updateText(
                  'birthDate',
                  dates[0] ? toIsoDateOnly(dates[0]) : ''
                );
              }}
            >
              <DatePickerInput
                id="user-birth-date"
                labelText="Data de nascimento"
                placeholder="dd/mm/aaaa"
                invalid={Boolean(errors.birthDate)}
                invalidText={errors.birthDate}
              />
            </DatePicker>
          </div>

          <div className="form-field">
            <TextInput
              id="user-mother-name"
              labelText="Nome da mãe"
              placeholder="Ex.: Maria Helena Souza"
              value={values.motherName}
              onChange={handleTextChange('motherName')}
              invalid={Boolean(errors.motherName)}
              invalidText={errors.motherName}
              maxLength={120}
              required
            />
          </div>
        </div>
      ) : null}

      {currentStep === 1 ? (
        <div className="form-grid">
          <div className="form-field">
            <TextInput
              id="user-phone"
              type="tel"
              labelText="Telefone de contato"
              placeholder="+55 11 90000-0000"
              value={values.phone}
              onChange={handleTextChange('phone')}
              invalid={Boolean(errors.phone)}
              invalidText={errors.phone}
              maxLength={40}
              required
            />
          </div>

          <div className="form-field">
            <TextInput
              id="user-email"
              type="email"
              labelText="E-mail"
              placeholder="nome.sobrenome@empresa.com"
              value={values.email}
              onChange={handleTextChange('email')}
              invalid={Boolean(errors.email)}
              invalidText={errors.email}
              maxLength={160}
              required
            />
          </div>

          <div className="form-field form-field--full">
            <TextArea
              id="user-address"
              labelText="Endereço completo"
              placeholder="Rua, número, complemento, bairro, cidade/UF"
              value={values.address}
              onChange={handleTextChange('address')}
              invalid={Boolean(errors.address)}
              invalidText={errors.address}
              maxLength={300}
              rows={3}
              required
            />
          </div>

          <div className="form-field">
            <TextInput
              id="user-zip-code"
              labelText="CEP"
              placeholder="00000-000"
              value={values.zipCode}
              onChange={(event) =>
                updateText('zipCode', formatZipCode(event.target.value))
              }
              invalid={Boolean(errors.zipCode)}
              invalidText={errors.zipCode}
              maxLength={9}
              required
            />
          </div>
        </div>
      ) : null}

      {currentStep === 2 ? (
        <div className="form-grid">
          <div className="form-field form-field--full">
            <TextInput
              id="user-document"
              labelText="CNH ou RG com CPF"
              placeholder="Ex.: CNH 12345678900 ou RG 12.345.678-9 com CPF"
              helperText="Informe o número ou a referência do documento apresentado."
              value={values.document}
              onChange={handleTextChange('document')}
              invalid={Boolean(errors.document)}
              invalidText={errors.document}
              maxLength={120}
              required
            />
          </div>

          <div className="form-field form-field--full">
            <p className="document-uploader__label">
              Documento de identidade
            </p>
            <p className="document-uploader__description">
              Envie o documento em PDF, JPG ou PNG, com até 5 MB.
            </p>

            <FileUploaderDropContainer
              key={uploaderKey}
              id="user-document-upload"
              labelText="Arraste o documento ou clique para enviar"
              accept={IDENTITY_DOCUMENT_ACCEPT}
              maxFileSize={MAX_IDENTITY_DOCUMENT_BYTES}
              multiple={false}
              onAddFiles={(_event, { addedFiles }) => {
                const file = addedFiles[0];

                if (!file) {
                  return;
                }

                const error = validateIdentityDocument(file);

                if (error) {
                  setDocumentError(error);
                  return;
                }

                setDocumentError(null);
                setPendingDocument(file);
              }}
            />

            {documentError ? (
              <InlineNotification
                kind="error"
                lowContrast
                hideCloseButton
                title="Arquivo inválido"
                subtitle={documentError}
                className="document-uploader__notification"
              />
            ) : null}

            {pendingDocument ? (
              <>
                <FileUploaderItem
                  uuid="pending-identity-document"
                  name={pendingDocument.name}
                  status="edit"
                  iconDescription="Remover documento selecionado"
                  onDelete={() => {
                    setPendingDocument(null);
                    setUploaderKey((key) => key + 1);
                  }}
                />
                <p className="document-uploader__hint">
                  {formatFileSize(pendingDocument.size)} · o arquivo será
                  enviado ao salvar o cadastro.
                </p>
              </>
            ) : documentFile ? (
              <>
                <FileUploaderItem
                  uuid={documentFile.id}
                  name={documentFile.name}
                  status="complete"
                  iconDescription="Remover documento atual"
                  onDelete={() => {
                    setDocumentFile(null);
                    setUploaderKey((key) => key + 1);
                  }}
                />
                <p className="document-uploader__hint">
                  {formatFileSize(documentFile.size)} · documento atual. Selecione
                  outro arquivo para substituir.
                </p>
              </>
            ) : null}
          </div>

          <div className="form-field form-field--full">
            <TextInput
              id="user-username"
              labelText="Login de acesso"
              placeholder="Ex.: ana.souza"
              helperText="Use letras, números, ponto, hífen ou sublinhado."
              value={values.username}
              onChange={handleTextChange('username')}
              invalid={Boolean(errors.username)}
              invalidText={errors.username}
              maxLength={60}
              required
            />
          </div>

          <div className="form-field">
            <Select
              id="user-role"
              labelText="Perfil de acesso"
              value={values.role}
              onChange={(event) => updateSelect('role', event.target.value)}
              invalid={Boolean(errors.role)}
              invalidText={errors.role}
            >
              {USER_ROLES.map((role) => (
                <SelectItem key={role} value={role} text={role} />
              ))}
            </Select>
          </div>

          <div className="form-field">
            <Select
              id="user-status"
              labelText="Status da conta"
              value={values.status}
              onChange={(event) => updateSelect('status', event.target.value)}
              invalid={Boolean(errors.status)}
              invalidText={errors.status}
            >
              {USER_STATUSES.map((status) => (
                <SelectItem key={status} value={status} text={status} />
              ))}
            </Select>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
