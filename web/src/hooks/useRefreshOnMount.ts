import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

export function useRefreshOnMount(queryKeys: (string | string[])[]) {
    const queryClient = useQueryClient();

    useEffect(() => {
        queryKeys.forEach((key) => {
            queryClient.invalidateQueries({ queryKey: Array.isArray(key) ? key : [key] });
        });
    }, []);
}

export function useRefreshOnMountByPrefix(prefix: string) {
    const queryClient = useQueryClient();

    useEffect(() => {
        queryClient.invalidateQueries({
            predicate: (query) => {
                const queryKey = query.queryKey;
                return Array.isArray(queryKey) && queryKey[0] === prefix;
            },
        });
    }, []);
}

export function usePageRefresh(queryKey: string | string[], onPageChange?: (page: number) => void) {
    const queryClient = useQueryClient();

    const resetPage = () => {
        queryClient.invalidateQueries({ queryKey: Array.isArray(queryKey) ? queryKey : [queryKey] });
    };

    useEffect(() => {
        resetPage();
    }, []);

    return { resetPage };
}
