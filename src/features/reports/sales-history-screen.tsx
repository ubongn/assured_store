import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { getRepositories } from '@/data';
import type { SaleSummary } from '@/data/repositories';
import { formatDateTime, formatMoney } from '@/domain';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const METHOD_LABEL: Record<string, string> = {
  cash: 'Cash',
  card: 'Card',
  transfer: 'Transfer',
  other: 'Other',
};

export function SalesHistoryScreen() {
  const router = useRouter();
  const theme = useTheme();

  const [sales, setSales] = useState<SaleSummary[]>([]);

  const load = useCallback(async () => {
    try {
      setSales(await getRepositories().sales.list());
    } catch (error) {
      console.error('Failed to load sales', error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={sales}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Pressable
            onPress={() =>
              router.push({ pathname: '/reports/detail', params: { id: item.id } })
            }
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}>
            <View style={styles.rowInfo}>
              <ThemedText type="smallBold">{item.receiptNumber}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {formatDateTime(item.createdAt)} · {item.itemCount} item
                {item.itemCount === 1 ? '' : 's'}
              </ThemedText>
            </View>
            <View style={styles.rowRight}>
              <ThemedText type="smallBold">{formatMoney(item.totalMinor)}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {METHOD_LABEL[item.paymentMethod] ?? item.paymentMethod}
              </ThemedText>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <ThemedText type="subtitle">No sales yet</ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.emptyText}>
              Completed sales from the POS tab will appear here.
            </ThemedText>
            <Button title="Go to POS" variant="secondary" onPress={() => router.push('/')} />
          </View>
        }
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  list: {
    padding: Spacing.four,
    gap: Spacing.two,
    flexGrow: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Spacing.two,
    padding: Spacing.three,
  },
  rowInfo: {
    flex: 1,
    gap: 2,
  },
  rowRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  empty: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.six,
  },
  emptyText: {
    textAlign: 'center',
    marginBottom: Spacing.two,
  },
});
