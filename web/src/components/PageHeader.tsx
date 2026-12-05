import { Button, Tag } from '@carbon/react';
import { Add } from '@carbon/icons-react';

interface PageHeaderProps {
  isMockMode: boolean;
  onCreate: () => void;
}

export function PageHeader({ isMockMode, onCreate }: PageHeaderProps) {
  return (
    <div className="page-header">
      <div className="page-header__copy">
        <p className="page-header__eyebrow">Segurança e acessos</p>
        <h1 className="page-header__title">Contas de usuário</h1>
        <p className="page-header__description">
          Gerencie os dados pessoais, documentos, perfis de acesso e o status de
          cada usuário da plataforma ZTE.
        </p>
        {isMockMode ? (
          <div className="page-header__badges">
            <Tag type="cool-gray" size="md">
              Modo demonstração
            </Tag>
            <span className="page-header__badge-text">
              Os dados ficam salvos apenas neste navegador.
            </span>
          </div>
        ) : null}
      </div>
      <div className="page-header__actions">
        <Button renderIcon={Add} onClick={onCreate} size="lg">
          Novo usuário
        </Button>
      </div>
    </div>
  );
}
