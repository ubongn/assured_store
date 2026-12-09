import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { getRepositories } from '@/data';
import type { SaleDetail } from '@/data/repositories';
import { printReceipt, shareReceiptPdf } from '@/services/receipts/receipt-service';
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

export function SaleDetailScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [detail, setDetail] = useState<SaleDetail | null>(null);
  const [sellerName, setSellerName] = useState('—');
  const [notFound, setNotFound] = useState(false);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const repos = getRepositories();
        const found = await repos.sales.getDetail(id);
        if (cancelled) return;

        if (!found) {
          setNotFound(true);
          return;
        }

        setDetail(found);

        const seller = await repos.users.getById(found.sale.soldById);
        if (!cancelled && seller) setSellerName(seller.displayName);
      } catch (error) {
        console.error('Failed to load sale detail', error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (notFound) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText type="subtitle">Sale not found</ThemedText>
      </ThemedView>
    );
  }

  if (!detail) {
    return <ThemedView style={styles.center} />;
  }

  const { sale, items } = detail;
  const cogs = items.reduce((sum, item) => sum + item.costPriceMinor * item.quantity, 0);
  const profit = sale.totalMinor - cogs;

  const onPrint = async () => {
    try {
      await printReceipt(detail);
    } catch (error) {
      console.error('Failed to print receipt', error);
      Alert.alert(
        'Could not print',
        error instanceof Error ? error.message : 'Printing the receipt failed.',
      );
    }
  };

  const onShare = async () => {
    setSharing(true);
    try {
      await shareReceiptPdf(detail);
    } catch (error) {
      console.error('Failed to share receipt', error);
      Alert.alert('Could not share', 'Sharing failed. You can print it instead.', [
        { text: 'OK', style: 'cancel' },
        { text: 'Print instead', onPress: () => void onPrint() },
      ]);
    } finally {
      setSharing(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ title: sale.receiptNumber }} />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.headerCard, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="smallBold">{sale.receiptNumber}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {formatDateTime(sale.createdAt)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {METHOD_LABEL[sale.paymentMethod] ?? sale.paymentMethod} · sold by {sellerName}
          </ThemedText>
        </View>

        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <ThemedText type="smallBold">Items</ThemedText>
          {items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.itemInfo}>
                <ThemedText type="small" numberOfLines={1}>
                  {item.productName}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {item.quantity} × {formatMoney(item.unitPriceMinor)}
                </ThemedText>
              </View>
              <ThemedText type="small">{formatMoney(item.lineTotalMinor)}</ThemedText>
            </View>
          ))}
        </View>

        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <TotalsRow label="Subtotal" value={formatMoney(sale.subtotalMinor)} />
          {sale.discountMinor > 0 ? (
            <TotalsRow
              label="Discount"
              value={`−${formatMoney(sale.discountMinor)}`}
              valueColor={theme.danger}
            />
          ) : null}
          <TotalsRow label="Total" value={formatMoney(sale.totalMinor)} bold />
          <TotalsRow label="Received" value={formatMoney(sale.amountPaidMinor)} />
          {sale.changeMinor > 0 ? (
            <TotalsRow label="Change" value={formatMoney(sale.changeMinor)} />
          ) : null}
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <TotalsRow
            label="Profit"
            value={formatMoney(profit)}
            valueColor={profit < 0 ? theme.danger : theme.success}
            bold
          />
        </View>

        <View style={styles.receiptActions}>
          <Button title="Share receipt (PDF)" variant="secondary" onPress={onShare} loading={sharing} />
          <Button title="Print receipt" variant="secondary" onPress={onPrint} />
        </View>
      </ScrollView>
    </ThemedView>
  );
}

function TotalsRow({
  label,
  value,
  bold = false,
  valueColor,
}: {
  label: string;
  value: string;
  bold?: boolean;
  valueColor?: string;
}) {
  return (
    <View style={styles.totalRow}>
      <ThemedText type={bold ? 'smallBold' : 'small'} themeColor={bold ? undefined : 'textSecondary'}>
        {label}
      </ThemedText>
      <ThemedText
        type={bold ? 'smallBold' : 'small'}
        style={valueColor ? { color: valueColor } : undefined}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: Spacing.four,
    gap: Spacing.three,
    paddingBottom: Spacing.six,
  },
  headerCard: {
    gap: 2,
    padding: Spacing.three,
    borderRadius: Spacing.two,
  },
  card: {
    gap: Spacing.two,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Spacing.two,
    padding: Spacing.three,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  itemInfo: {
    flex: 1,
    gap: 1,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: Spacing.one,
  },
  receiptActions: {
    gap: Spacing.two,
  },
});
