import { Tile } from '@carbon/react';
import { Locked, UserAdmin, UserFollow, UserMultiple } from '@carbon/icons-react';
import type { UserStats } from '../utils/user';

interface StatsTilesProps {
  stats: UserStats;
  loading: boolean;
}

const tiles = [
  {
    key: 'total',
    label: 'Total de contas',
    helper: 'Contas cadastradas',
    icon: UserMultiple,
  },
  {
    key: 'active',
    label: 'Contas ativas',
    helper: 'Acesso liberado',
    icon: UserFollow,
  },
  {
    key: 'blocked',
    label: 'Contas bloqueadas',
    helper: 'Requer atenção',
    icon: Locked,
  },
  {
    key: 'admins',
    label: 'Administradores',
    helper: 'Acesso elevado',
    icon: UserAdmin,
  },
] as const;

export function StatsTiles({ stats, loading }: StatsTilesProps) {
  return (
    <section className="stats-grid" aria-label="Resumo das contas">
      {tiles.map((tile) => {
        const Icon = tile.icon;

        return (
          <Tile key={tile.key} className="stat-tile">
            <div className="stat-tile__top">
              <p className="stat-tile__label">{tile.label}</p>
              <Icon size={20} className="stat-tile__icon" aria-hidden="true" />
            </div>
            <p className="stat-tile__value">
              {loading ? '—' : stats[tile.key]}
            </p>
            <p className="stat-tile__helper">{tile.helper}</p>
          </Tile>
        );
      })}
    </section>
  );
}
