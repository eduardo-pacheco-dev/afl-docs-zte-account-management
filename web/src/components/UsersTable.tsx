import {
  Button,
  DataTable,
  DataTableSkeleton,
  Dropdown,
  OverflowMenu,
  OverflowMenuItem,
  Pagination,
  Search,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  Tag,
  type DataTableHeader,
} from '@carbon/react';
import { Renew, UserMultiple } from '@carbon/icons-react';
import type {
  RoleFilter,
  StatusFilter,
  User,
  UserRole,
  UserStatus,
} from '../types/user';
import { USER_ROLES, USER_STATUSES } from '../types/user';
import {
  formatDateTime,
  statusTagType,
  userInitials,
} from '../utils/user';

interface UsersTableProps {
  users: User[];
  totalUsers: number;
  search: string;
  statusFilter: StatusFilter;
  roleFilter: RoleFilter;
  page: number;
  pageSize: number;
  loading: boolean;
  refreshing: boolean;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: StatusFilter) => void;
  onRoleChange: (value: RoleFilter) => void;
  onPageChange: (page: number, pageSize: number) => void;
  onRefresh: () => void;
  onCreate: () => void;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  onViewDetails: (user: User) => void;
}

const headers: DataTableHeader[] = [
  { key: 'name', header: 'Nome', isSortable: true },
  { key: 'cpf', header: 'CPF', isSortable: true },
  { key: 'phone', header: 'Telefone', isSortable: true },
  { key: 'role', header: 'Perfil', isSortable: true },
  { key: 'status', header: 'Status', isSortable: true },
  { key: 'updatedAt', header: 'Atualizado em', isSortable: true },
  { key: 'actions', header: '', isSortable: false },
];

const ALL_STATUSES = 'Todos os status';
const ALL_ROLES = 'Todos os perfis';

export function UsersTable({
  users,
  totalUsers,
  search,
  statusFilter,
  roleFilter,
  page,
  pageSize,
  loading,
  refreshing,
  onSearchChange,
  onStatusChange,
  onRoleChange,
  onPageChange,
  onRefresh,
  onCreate,
  onEdit,
  onDelete,
  onViewDetails,
}: UsersTableProps) {
  const rows = users.map((user) => ({
    id: user.id,
    name: user.name,
    cpf: user.cpf,
    phone: user.phone,
    role: user.role,
    status: user.status,
    updatedAt: user.updatedAt,
    actions: '',
  }));

  const usersById = new Map(users.map((user) => [user.id, user]));

  return (
    <section className="users-panel" aria-labelledby="users-panel-title">
      <div className="users-panel__heading">
        <div>
          <h2 id="users-panel-title" className="users-panel__title">
            Contas cadastradas
          </h2>
          <p className="users-panel__subtitle" aria-live="polite">
            {loading
              ? 'Carregando contas…'
              : `${users.length} de ${totalUsers} ${
                  totalUsers === 1 ? 'conta' : 'contas'
                }`}
          </p>
        </div>
        <Button
          kind="ghost"
          size="md"
          renderIcon={Renew}
          onClick={onRefresh}
          disabled={refreshing}
        >
          {refreshing ? 'Atualizando…' : 'Atualizar'}
        </Button>
      </div>

      <div className="users-toolbar">
        <Search
          id="users-search"
          size="lg"
          labelText="Buscar contas"
          placeholder="Buscar por nome, CPF, e-mail, RG ou telefone"
          closeButtonLabelText="Limpar busca"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          onClear={() => onSearchChange('')}
          className="users-toolbar__search"
        />

        <Dropdown<string>
          id="users-status-filter"
          type="inline"
          size="lg"
          titleText="Status"
          label="Filtrar por status"
          items={[ALL_STATUSES, ...USER_STATUSES]}
          selectedItem={
            statusFilter === 'all' ? ALL_STATUSES : statusFilter
          }
          itemToString={(item) => item ?? ''}
          onChange={({ selectedItem }) => {
            if (!selectedItem || selectedItem === ALL_STATUSES) {
              onStatusChange('all');
              return;
            }

            onStatusChange(selectedItem as UserStatus);
          }}
          className="users-toolbar__filter"
        />

        <Dropdown<string>
          id="users-role-filter"
          type="inline"
          size="lg"
          titleText="Perfil"
          label="Filtrar por perfil"
          items={[ALL_ROLES, ...USER_ROLES]}
          selectedItem={roleFilter === 'all' ? ALL_ROLES : roleFilter}
          itemToString={(item) => item ?? ''}
          onChange={({ selectedItem }) => {
            if (!selectedItem || selectedItem === ALL_ROLES) {
              onRoleChange('all');
              return;
            }

            onRoleChange(selectedItem as UserRole);
          }}
          className="users-toolbar__filter"
        />
      </div>

      {loading ? (
        <DataTableSkeleton
          columnCount={headers.length}
          rowCount={6}
          showHeader
          showToolbar={false}
          aria-label="Carregando contas de usuário"
        />
      ) : (
        <DataTable
          rows={rows}
          headers={headers}
          useZebraStyles
          size="lg"
          sortRow={(cellA, cellB, { sortDirection }) => {
            const first = String(cellA ?? '');
            const second = String(cellB ?? '');
            const result = first.localeCompare(second, 'pt-BR', {
              sensitivity: 'base',
              numeric: true,
            });

            return sortDirection === 'DESC' ? -result : result;
          }}
          render={({
            rows: tableRows,
            headers: tableHeaders,
            getHeaderProps,
            getRowProps,
            getTableProps,
          }) => {
            const start = (page - 1) * pageSize;
            const pageRows = tableRows.slice(start, start + pageSize);

            return (
              <TableContainer className="users-table-container">
                <Table
                  {...getTableProps()}
                  aria-label="Contas de usuário da plataforma ZTE"
                >
                  <TableHead>
                    <TableRow>
                      {tableHeaders.map((header) => (
                        <TableHeader
                          {...getHeaderProps({ header })}
                          key={header.key}
                        >
                          {header.header}
                        </TableHeader>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {pageRows.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={tableHeaders.length}>
                          <div className="users-empty">
                            <UserMultiple
                              size={32}
                              aria-hidden="true"
                              className="users-empty__icon"
                            />
                            <p className="users-empty__title">
                              Nenhuma conta encontrada
                            </p>
                            <p className="users-empty__description">
                              {totalUsers === 0
                                ? 'Comece criando a primeira conta de usuário da plataforma.'
                                : 'Ajuste a busca ou os filtros para encontrar outras contas.'}
                            </p>
                            {totalUsers === 0 ? (
                              <Button onClick={onCreate} size="md">
                                Criar primeira conta
                              </Button>
                            ) : null}
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      pageRows.map((row) => {
                        const user = usersById.get(row.id);

                        if (!user) {
                          return null;
                        }

                        return (
                          <TableRow {...getRowProps({ row })} key={row.id}>
                            <TableCell key="name">
                              <div className="user-cell">
                                <span
                                  className="user-cell__avatar"
                                  aria-hidden="true"
                                >
                                  {userInitials(user.name)}
                                </span>
                                <div className="user-cell__content">
                                  <button
                                    type="button"
                                    className="user-cell__name user-cell__name--link"
                                    onClick={() => onViewDetails(user)}
                                  >
                                    {user.name}
                                  </button>
                                  <p className="user-cell__email">
                                    {user.email}
                                  </p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell key="cpf">
                              <span className="nowrap">
                                {user.cpf || '—'}
                              </span>
                            </TableCell>
                            <TableCell key="phone">
                              <span className="nowrap">
                                {user.phone || '—'}
                              </span>
                            </TableCell>
                            <TableCell key="role">{user.role}</TableCell>
                            <TableCell key="status">
                              <Tag
                                type={statusTagType(user.status)}
                                size="md"
                              >
                                {user.status}
                              </Tag>
                            </TableCell>
                            <TableCell key="updatedAt">
                              <span className="nowrap">
                                {formatDateTime(user.updatedAt)}
                              </span>
                            </TableCell>
                            <TableCell key="actions" className="actions-cell">
                              <OverflowMenu
                                size="sm"
                                flipped
                                iconDescription={`Ações para ${user.name}`}
                                onClick={(event) => event.stopPropagation()}
                              >
                                <OverflowMenuItem
                                  itemText="Ver detalhes"
                                  onClick={() => onViewDetails(user)}
                                />
                                <OverflowMenuItem
                                  itemText="Editar conta"
                                  onClick={() => onEdit(user)}
                                />
                                <OverflowMenuItem
                                  itemText="Excluir conta"
                                  isDelete
                                  hasDivider
                                  onClick={() => onDelete(user)}
                                />
                              </OverflowMenu>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            );
          }}
        />
      )}

      {!loading && users.length > 0 ? (
        <Pagination
          className="users-pagination"
          page={page}
          pageSize={pageSize}
          pageSizes={[10, 20, 50]}
          totalItems={users.length}
          onChange={({ page: nextPage, pageSize: nextPageSize }) =>
            onPageChange(nextPage, nextPageSize)
          }
          backwardText="Página anterior"
          forwardText="Próxima página"
          itemsPerPageText="Itens por página"
          itemRangeText={(min, max, total) => `${min}–${max} de ${total} itens`}
          pageRangeText={(_current, total) => `de ${total} páginas`}
          pageNumberText="Número da página"
          pageSelectLabelText={(total) => `Selecione a página de ${total}`}
          size="md"
        />
      ) : null}
    </section>
  );
}
