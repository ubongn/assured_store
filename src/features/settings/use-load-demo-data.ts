import { useCallback } from 'react';
import { Alert } from 'react-native';

import { loadDemoData } from '@/data/seed';
import { useSession } from '@/store/session';

/**
 * Shared "load demo data" confirmation, used by both the More screen and the
 * empty states on Products / POS so the action is always one tap away.
 */
export function useLoadDemoData() {
  const user = useSession((s) => s.user);

  return useCallback(() => {
    if (!user) return;

    Alert.alert(
      'Load demo data?',
      'Adds sample products and a week of sales history. Existing products are kept; demo sales are only added if you have none yet.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Load',
          onPress: () => {
            console.log('[assured] seed: button tapped by', user.username);
            void (async () => {
              try {
                const result = await loadDemoData(user.id);
                const parts = [
                  `${result.productsCreated} products`,
                  `${result.categoriesCreated} categories`,
                ];
                parts.push(
                  result.salesSkipped
                    ? 'sales left untouched (you already have some)'
                    : `${result.salesCreated} sales`,
                );
                Alert.alert('Demo data loaded', parts.join(', ') + '.');
              } catch (error) {
                console.error('[assured] seed failed:', error);
                Alert.alert(
                  'Failed',
                  error instanceof Error ? error.message : 'Could not load demo data',
                );
              }
            })();
          },
        },
      ],
    );
  }, [user]);
}
