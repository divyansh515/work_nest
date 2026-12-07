import { createContext, useCallback, useEffect, useState } from 'react';
import { fetchWorkspaceById, fetchWorkspaces } from '../services/workspaceService';
import { useAuth } from '../hooks/useAuth';

export const WorkspaceContext = createContext(null);

export const WorkspaceProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspace, setActiveWorkspace] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadWorkspaces = useCallback(async (preferredId = null) => {
    if (!isAuthenticated) {
      setWorkspaces([]);
      setActiveWorkspace(null);
      return;
    }

    setLoading(true);
    try {
      const list = await fetchWorkspaces();
      setWorkspaces(list);

      if (list.length === 0) {
        setActiveWorkspace(null);
        return;
      }

      const savedId = preferredId || localStorage.getItem('worknest_workspace_id');
      const matched = list.find((ws) => ws._id === savedId) || list[0];
      localStorage.setItem('worknest_workspace_id', matched._id);

      const detailed = await fetchWorkspaceById(matched._id);
      setActiveWorkspace(detailed);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadWorkspaces();
  }, [loadWorkspaces]);

  const selectWorkspace = useCallback(async (workspaceId) => {
    localStorage.setItem('worknest_workspace_id', workspaceId);
    const detailed = await fetchWorkspaceById(workspaceId);
    setActiveWorkspace(detailed);
    return detailed;
  }, []);

  const refreshActiveWorkspace = useCallback(async () => {
    if (!activeWorkspace?._id) return;
    await loadWorkspaces(activeWorkspace._id);
  }, [activeWorkspace?._id, loadWorkspaces]);

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        activeWorkspace,
        loading,
        loadWorkspaces,
        selectWorkspace,
        refreshActiveWorkspace,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};
