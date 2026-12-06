import { useCallback, useEffect, useMemo, useState } from 'react';
import { createUserRepository } from '../api';
import { getErrorMessage } from '../api/types';
import type { User, UserInput } from '../types/user';

function sortByName(users: User[]): User[] {
  return [...users].sort((a, b) =>
    a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' })
  );
}

export function useUsers() {
  const repository = useMemo(() => createUserRepository(), []);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      if (mode === 'initial') {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      setLoadError(null);

      try {
        const data = await repository.list();
        setUsers(sortByName(data));
      } catch (error) {
        setLoadError(getErrorMessage(error));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [repository]
  );

  useEffect(() => {
    void load('initial');
  }, [load]);

  const createUser = useCallback(
    async (input: UserInput) => {
      const created = await repository.create(input);
      setUsers((current) => sortByName([...current, created]));
      return created;
    },
    [repository]
  );

  const updateUser = useCallback(
    async (id: string, input: UserInput) => {
      const updated = await repository.update(id, input);
      setUsers((current) =>
        sortByName(current.map((user) => (user.id === id ? updated : user)))
      );
      return updated;
    },
    [repository]
  );

  const deleteUser = useCallback(
    async (id: string) => {
      await repository.remove(id);
      setUsers((current) => current.filter((user) => user.id !== id));
    },
    [repository]
  );

  const uploadDocument = useCallback(
    (file: File) => repository.uploadDocument(file),
    [repository]
  );

  const getDocumentFile = useCallback(
    (id: string) => repository.getDocumentFile(id),
    [repository]
  );

  return {
    users,
    loading,
    refreshing,
    loadError,
    refresh: () => load('refresh'),
    reload: () => load('initial'),
    createUser,
    updateUser,
    deleteUser,
    uploadDocument,
    getDocumentFile,
  };
}
