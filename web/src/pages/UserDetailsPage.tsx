import { useEffect, useState, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import {
  Breadcrumb,
  BreadcrumbItem,
  Button,
  InlineLoading,
  InlineNotification,
  OverflowMenu,
  OverflowMenuItem,
  Tag,
  Tile,
} from '@carbon/react';
import {
  Add,
  ArrowLeft,
  Download,
  Edit,
  TrashCan,
  View,
  ViewOff,
} from '@carbon/icons-react';
import { PasswordFormModal } from '../components/PasswordFormModal';
import { ProjectDeleteModal } from '../components/ProjectDeleteModal';
import { ProjectFormModal } from '../components/ProjectFormModal';
import type {
  User,
  UserDocumentFile,
  UserProject,
} from '../types/user';
import { formatFileSize } from '../utils/file';
import {
  formatDateOnlyForDisplay,
  formatDateTime,
  isProjectExpired,
  statusTagType,
  userInitials,
} from '../utils/user';

interface UserDetailsPageProps {
  users: User[];
  loading: boolean;
  loadError: string | null;
  onBack: () => void;
  onReload: () => void;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  onUpdateProjects: (user: User, projects: UserProject[]) => Promise<void>;
  onUpdatePassword: (user: User, password: string) => Promise<void>;
  onDownloadDocument: (documentFile: UserDocumentFile) => Promise<void>;
}

interface DetailItemProps {
  label: string;
  children: ReactNode;
}

function DetailItem({ label, children }: DetailItemProps) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{children || '—'}</dd>
    </>
  );
}

export function UserDetailsPage({
  users,
  loading,
  loadError,
  onBack,
  onReload,
  onEdit,
  onDelete,
  onUpdateProjects,
  onUpdatePassword,
  onDownloadDocument,
}: UserDetailsPageProps) {
  const { userId } = useParams<{ userId: string }>();
  const user = users.find((candidate) => candidate.id === userId);
  const [projectFormOpen, setProjectFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<UserProject | null>(null);
  const [removingProject, setRemovingProject] = useState<UserProject | null>(
    null
  );
  const [passwordFormOpen, setPasswordFormOpen] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  useEffect(() => {
    setPasswordVisible(false);
    setPasswordFormOpen(false);
    setEditingProject(null);
    setRemovingProject(null);
  }, [userId]);

  if (!user) {
    return (
      <div className="page-shell">
        <div className="details-state">
          {loading ? (
            <InlineLoading description="Carregando dados da conta…" />
          ) : (
            <>
              <InlineNotification
                kind={loadError ? 'error' : 'warning'}
                lowContrast
                hideCloseButton
                title={
                  loadError
                    ? 'Não foi possível carregar a conta'
                    : 'Conta não encontrada'
                }
                subtitle={
                  loadError ??
                  'A conta pode ter sido excluída ou o endereço acessado está incorreto.'
                }
              />
              <div className="details-state__actions">
                {loadError ? (
                  <Button kind="ghost" size="md" onClick={onReload}>
                    Tentar novamente
                  </Button>
                ) : null}
                <Button
                  kind="ghost"
                  size="md"
                  renderIcon={ArrowLeft}
                  onClick={onBack}
                >
                  Voltar para contas
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  const projects = user.projects ?? [];

  const openAddProject = () => {
    setEditingProject(null);
    setProjectFormOpen(true);
  };

  const openEditProject = (project: UserProject) => {
    setEditingProject(project);
    setProjectFormOpen(true);
  };

  const handleSaveProject = async (project: UserProject) => {
    const alreadyExists = projects.some(
      (current) => current.id === project.id
    );

    const nextProjects = alreadyExists
      ? projects.map((current) =>
          current.id === project.id ? project : current
        )
      : [...projects, project];

    await onUpdateProjects(user, nextProjects);
  };

  const handleRemoveProject = async (project: UserProject) => {
    await onUpdateProjects(
      user,
      projects.filter((current) => current.id !== project.id)
    );
  };

  const handleSavePassword = async (password: string) => {
    await onUpdatePassword(user, password);
    setPasswordVisible(false);
  };

  return (
    <>
      <div className="page-shell">
        <div className="details-toolbar">
          <Breadcrumb noTrailingSlash aria-label="Navegação da conta">
            <BreadcrumbItem href="#/">Contas de usuário</BreadcrumbItem>
            <BreadcrumbItem isCurrentPage>Detalhes da conta</BreadcrumbItem>
          </Breadcrumb>

          <Button
            kind="ghost"
            size="md"
            renderIcon={ArrowLeft}
            onClick={onBack}
          >
            Voltar para contas
          </Button>
        </div>

        {loadError ? (
          <InlineNotification
            kind="error"
            lowContrast
            hideCloseButton
            title="Não foi possível atualizar os dados"
            subtitle={loadError}
            className="details-notification"
          />
        ) : null}

        <Tile className="profile-hero">
          <div className="profile-hero__avatar" aria-hidden="true">
            {userInitials(user.name)}
          </div>

          <div className="profile-hero__body">
            <p className="profile-hero__eyebrow">Detalhes da conta</p>
            <h1 className="profile-hero__name">{user.name}</h1>

            <div className="profile-hero__badges">
              <Tag type={statusTagType(user.status)} size="md">
                {user.status}
              </Tag>
              <Tag type="outline" size="md">
                {user.role}
              </Tag>
            </div>

            <div className="profile-hero__meta">
              <span>CPF {user.cpf || '—'}</span>
              <span>Telefone {user.phone || '—'}</span>
              <span>Login {user.username || '—'}</span>
              <span>
                {projects.length}{' '}
                {projects.length === 1 ? 'projeto' : 'projetos'}
              </span>
            </div>
          </div>

          <div className="profile-hero__actions">
            <Button renderIcon={Edit} onClick={() => onEdit(user)}>
              Editar conta
            </Button>
            <Button
              kind="danger--ghost"
              renderIcon={TrashCan}
              onClick={() => onDelete(user)}
            >
              Excluir
            </Button>
          </div>
        </Tile>

        <div className="details-grid">
          <Tile className="details-card details-card--full">
            <h2 className="details-card__title">Dados pessoais</h2>
            <dl className="details-list">
              <DetailItem label="Nome completo">{user.name}</DetailItem>
              <DetailItem label="CPF">{user.cpf}</DetailItem>
              <DetailItem label="RG">{user.rg}</DetailItem>
              <DetailItem label="Data de nascimento">
                {formatDateOnlyForDisplay(user.birthDate)}
              </DetailItem>
              <DetailItem label="Nome da mãe">{user.motherName}</DetailItem>
            </dl>
          </Tile>

          <Tile className="details-card">
            <h2 className="details-card__title">Contato</h2>
            <dl className="details-list">
              <DetailItem label="Telefone de contato">
                {user.phone}
              </DetailItem>
              <DetailItem label="E-mail">{user.email}</DetailItem>
            </dl>
          </Tile>

          <Tile className="details-card">
            <h2 className="details-card__title">Endereço</h2>
            <dl className="details-list">
              <DetailItem label="Endereço completo">
                {user.address}
              </DetailItem>
              <DetailItem label="CEP">{user.zipCode}</DetailItem>
            </dl>
          </Tile>

          <Tile className="details-card">
            <h2 className="details-card__title">Documento</h2>
            <dl className="details-list">
              <DetailItem label="CNH ou RG com CPF">
                {user.document}
              </DetailItem>

              <DetailItem label="Arquivo do documento">
                {user.documentFile ? (
                  <div className="document-file-display">
                    <span className="details-code">
                      {user.documentFile.name}
                    </span>
                    <span className="document-file-display__meta">
                      {formatFileSize(user.documentFile.size)} ·{' '}
                      {formatDateTime(user.documentFile.uploadedAt)}
                    </span>
                    <Button
                      kind="ghost"
                      size="sm"
                      renderIcon={Download}
                      onClick={() => {
                        if (user.documentFile) {
                          void onDownloadDocument(user.documentFile);
                        }
                      }}
                    >
                      Baixar documento
                    </Button>
                  </div>
                ) : (
                  <span className="details-password-empty">
                    Nenhum arquivo enviado
                  </span>
                )}
              </DetailItem>
            </dl>
          </Tile>

          <Tile className="details-card">
            <h2 className="details-card__title">Acesso à plataforma</h2>
            <dl className="details-list">
              <DetailItem label="Login de acesso">
                <span className="details-code">{user.username}</span>
              </DetailItem>

              <dt>Senha de acesso</dt>
              <dd>
                <div className="password-display">
                  {user.password ? (
                    <span className="details-code details-password">
                      {passwordVisible ? user.password : '••••••••••'}
                    </span>
                  ) : (
                    <span className="details-password-empty">
                      Não definida
                    </span>
                  )}

                  <div className="password-actions">
                    {user.password ? (
                      <Button
                        kind="ghost"
                        size="sm"
                        hasIconOnly
                        renderIcon={passwordVisible ? ViewOff : View}
                        iconDescription={
                          passwordVisible
                            ? 'Ocultar senha'
                            : 'Mostrar senha'
                        }
                        onClick={() => setPasswordVisible((visible) => !visible)}
                      />
                    ) : null}

                    <Button
                      kind="ghost"
                      size="sm"
                      onClick={() => setPasswordFormOpen(true)}
                    >
                      {user.password ? 'Alterar senha' : 'Definir senha'}
                    </Button>
                  </div>
                </div>
              </dd>

              <DetailItem label="Perfil de acesso">{user.role}</DetailItem>
              <DetailItem label="Status da conta">
                <Tag type={statusTagType(user.status)} size="md">
                  {user.status}
                </Tag>
              </DetailItem>
            </dl>
          </Tile>

          <Tile className="details-card details-card--full">
            <div className="details-card__header">
              <div>
                <h2 className="details-card__title">Projetos</h2>
                <p className="details-card__subtitle">
                  Projetos em que o usuário está inscrito e a validade do
                  cadastro.
                </p>
              </div>
              <Button size="md" renderIcon={Add} onClick={openAddProject}>
                Adicionar projeto
              </Button>
            </div>

            {projects.length === 0 ? (
              <div className="projects-empty">
                <p className="projects-empty__title">
                  Nenhum projeto vinculado
                </p>
                <p className="projects-empty__description">
                  Adicione um projeto para registrar a participação e a validade
                  do cadastro deste usuário.
                </p>
              </div>
            ) : (
              <ul className="project-list">
                {projects.map((project) => {
                  const expired = isProjectExpired(project.validUntil);

                  return (
                    <li className="project-list__item" key={project.id}>
                      <div className="project-list__main">
                        <p className="project-list__name">{project.name}</p>
                        <p className="project-list__meta">
                          Validade do cadastro:{' '}
                          {formatDateOnlyForDisplay(project.validUntil)}
                        </p>
                      </div>

                      <Tag
                        type={expired ? 'red' : 'green'}
                        size="md"
                      >
                        {expired ? 'Vencido' : 'Vigente'}
                      </Tag>

                      <OverflowMenu
                        size="sm"
                        flipped
                        iconDescription={`Ações para o projeto ${project.name}`}
                      >
                        <OverflowMenuItem
                          itemText="Editar projeto"
                          onClick={() => openEditProject(project)}
                        />
                        <OverflowMenuItem
                          itemText="Remover projeto"
                          isDelete
                          hasDivider
                          onClick={() => setRemovingProject(project)}
                        />
                      </OverflowMenu>
                    </li>
                  );
                })}
              </ul>
            )}
          </Tile>

          <Tile className="details-card details-card--full">
            <h2 className="details-card__title">Informações do registro</h2>
            <dl className="details-list">
              <DetailItem label="ID da conta">
                <span className="details-code">{user.id}</span>
              </DetailItem>
              <DetailItem label="Criado em">
                {formatDateTime(user.createdAt)}
              </DetailItem>
              <DetailItem label="Atualizado em">
                {formatDateTime(user.updatedAt)}
              </DetailItem>
            </dl>
          </Tile>
        </div>
      </div>

      <ProjectFormModal
        open={projectFormOpen}
        project={editingProject}
        onClose={() => setProjectFormOpen(false)}
        onSubmit={handleSaveProject}
      />

      <ProjectDeleteModal
        project={removingProject}
        onClose={() => setRemovingProject(null)}
        onConfirm={handleRemoveProject}
      />

      <PasswordFormModal
        open={passwordFormOpen}
        user={user}
        onClose={() => setPasswordFormOpen(false)}
        onSubmit={handleSavePassword}
      />
    </>
  );
}
