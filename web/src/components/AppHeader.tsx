import {
  Header,
  HeaderGlobalAction,
  HeaderGlobalBar,
  HeaderName,
  SkipToContent,
} from '@carbon/react';
import { Add, Renew } from '@carbon/icons-react';

interface AppHeaderProps {
  refreshing: boolean;
  onRefresh: () => void;
  onCreate: () => void;
}

export function AppHeader({
  refreshing,
  onRefresh,
  onCreate,
}: AppHeaderProps) {
  return (
    <Header aria-label="Gerenciamento de contas da plataforma ZTE">
      <SkipToContent
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          const main = document.getElementById('main-content');
          main?.focus();
          main?.scrollIntoView();
        }}
      >
        Ir para o conteúdo principal
      </SkipToContent>
      <HeaderName href="#/" prefix="ZTE">
        Contas de usuário
      </HeaderName>
      <HeaderGlobalBar>
        <HeaderGlobalAction
          aria-label="Atualizar lista de contas"
          onClick={refreshing ? undefined : onRefresh}
          tooltipAlignment="end"
        >
          <Renew size={20} />
        </HeaderGlobalAction>
        <HeaderGlobalAction
          aria-label="Criar nova conta"
          onClick={onCreate}
          tooltipAlignment="end"
        >
          <Add size={20} />
        </HeaderGlobalAction>
      </HeaderGlobalBar>
    </Header>
  );
}
