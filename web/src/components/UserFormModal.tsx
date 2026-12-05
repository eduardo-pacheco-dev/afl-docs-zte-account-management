import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
} from 'react';
import {
  DatePicker,
  DatePickerInput,
  InlineNotification,
  Modal,
  Select,
  SelectItem,
  TextArea,
  TextInput,
} from '@carbon/react';
import type { User, UserInput } from '../types/user';
import { USER_ROLES, USER_STATUSES } from '../types/user';
import { getErrorMessage } from '../api/types';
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

interface UserFormModalProps {
  open: boolean;
  user: User | null;
  users: User[];
  onClose: () => void;
  onSubmit: (input: UserInput) => Promise<void>;
}

export function UserFormModal({
  open,
  user,
  users,
  onClose,
  onSubmit,
}: UserFormModalProps) {
  const [values, setValues] = useState<UserInput>(emptyUserInput);
  const [errors, setErrors] = useState<UserFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const birthDateValue = useMemo(
    () => parseDateOnly(values.birthDate),
    [values.birthDate]
  );
  useEffect(() => {
    if (!open) {
      return;
    }

    setValues(user ? toUserInput(user) : emptyUserInput());
    setErrors({});
    setSubmitError(null);
    setSubmitting(false);
  }, [open, user]);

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

  const handleSubmit = async () => {
    const normalized: UserInput = {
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
    };

    const nextErrors = validateUserInput(normalized, users, user?.id ?? null);

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSubmitError(null);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      await onSubmit(normalized);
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
      primaryButtonText={submitting ? 'Salvando…' : 'Salvar'}
      secondaryButtonText="Cancelar"
      primaryButtonDisabled={submitting}
      preventCloseOnClickOutside
      hasScrollingContent
      onRequestClose={() => {
        if (!submitting) {
          onClose();
        }
      }}
      onRequestSubmit={handleSubmit}
    >
      <p className="modal-description">
        {user
          ? 'Atualize os dados pessoais, o documento e o acesso da conta.'
          : 'Preencha os dados pessoais e de acesso para cadastrar o usuário na plataforma ZTE.'}
      </p>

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

      <fieldset className="form-section">
        <legend className="form-section__title">Dados pessoais</legend>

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
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section__title">Contato</legend>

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
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section__title">Endereço</legend>

        <div className="form-grid">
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
              rows={2}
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
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section__title">Documento</legend>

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
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section__title">Acesso à plataforma</legend>

        <div className="form-grid">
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
      </fieldset>
    </Modal>
  );
}
