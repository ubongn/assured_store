import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { getRepositories } from '@/data';
import type { DailyRevenue, DashboardSummary, DateRange, TopProduct } from '@/data/repositories';
import { formatMoney, type Product } from '@/domain';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { TabBar } from '@/components/ui/tab-bar';
import { Montserrat } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { BarChart } from './components/bar-chart';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
type Period = 'today' | '7d' | '30d';

const PERIODS: { value: Period; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
];

function rangeFor(period: Period): DateRange {
  const now = new Date();
  const to = now.toISOString();

  const from = new Date(now);
  if (period === 'today') {
    from.setHours(0, 0, 0, 0);
  } else {
    from.setDate(from.getDate() - (period === '7d' ? 6 : 29));
    from.setHours(0, 0, 0, 0);
  }

  return { from: from.toISOString(), to };
}

const EMPTY_SUMMARY: DashboardSummary = {
  totalRevenueMinor: 0,
  totalProfitMinor: 0,
  salesCount: 0,
  itemsSold: 0,
  lowStockCount: 0,
};

export function ReportsScreen() {
  const router = useRouter();
  const theme = useTheme();

  const [period, setPeriod] = useState<Period>('7d');
  const [summary, setSummary] = useState<DashboardSummary>(EMPTY_SUMMARY);
  const [revenue, setRevenue] = useState<DailyRevenue[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [lowStock, setLowStock] = useState<Product[]>([]);

  const load = useCallback(async () => {
    try {
      const repos = getRepositories();
      const range = rangeFor(period);

      const [nextSummary, nextRevenue, nextTop, nextLow] = await Promise.all([
        repos.reports.getDashboardSummary(range),
        repos.reports.getRevenueByDay(range),
        repos.reports.getTopProducts(range, 5),
        repos.reports.getLowStockProducts(),
      ]);

      setSummary(nextSummary);
      setRevenue(nextRevenue);
      setTopProducts(nextTop);
      setLowStock(nextLow);
    } catch (error) {
      console.error('Failed to load reports', error);
    }
  }, [period]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <ThemedView className="flex-1">
      <ScrollView contentContainerClassName="gap-3 p-4 pb-8">
        <View className="-mx-4">
          <TabBar
            tabs={PERIODS.map((option) => ({ key: option.value, label: option.label }))}
            value={period}
            onChange={(key) => setPeriod(key as Period)}
          />
        </View>

        {/* Headline numbers */}
        <View className="flex-row flex-wrap gap-3">
          <StatCard
            icon="cash-multiple"
            label="Revenue"
            value={formatMoney(summary.totalRevenueMinor)}
            tint="rgba(32, 138, 239, 0.14)"
            tintFg={theme.primary}
            basis="45%"
          />
          <StatCard
            icon="trending-up"
            label="Profit"
            value={formatMoney(summary.totalProfitMinor)}
            tint="rgba(22, 163, 74, 0.14)"
            tintFg={summary.totalProfitMinor < 0 ? theme.danger : theme.success}
            valueColor={summary.totalProfitMinor < 0 ? theme.danger : theme.success}
            basis="45%"
          />
          <StatCard
            icon="receipt"
            label="Sales"
            value={String(summary.salesCount)}
            tint="rgba(109, 40, 217, 0.14)"
            tintFg="#6D28D9"
            basis="45%"
          />
          <StatCard
            icon="package-variant"
            label="Items sold"
            value={String(summary.itemsSold)}
            tint="rgba(217, 119, 6, 0.14)"
            tintFg={theme.warning}
            basis="45%"
          />
        </View>

        <Card title="Revenue by day" icon="chart-bar">
          {revenue.length === 0 ? (
            <EmptyLine text="No sales in this period." />
          ) : (
            <BarChart
              data={revenue.map((row) => ({ date: row.date, valueMinor: row.revenueMinor }))}
              color={theme.primary}
              labelColor={theme.textSecondary}
            />
          )}
        </Card>

        <Card title="Top products" icon="trophy">
          {topProducts.length === 0 ? (
            <EmptyLine text="No sales in this period." />
          ) : (
            <View className="gap-2.5">
              {topProducts.map((product, index) => (
                <View key={product.productId} className="flex-row items-center gap-3">
                  <View
                    className="h-7 w-7 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: index === 0 ? theme.primary : theme.backgroundElement,
                    }}>
                    <ThemedText
                      type="small"
                      style={{
                        color: index === 0 ? theme.primaryText : theme.textSecondary,
                        fontFamily: Montserrat.bold,
                      }}>
                      {index + 1}
                    </ThemedText>
                  </View>
                  <View className="flex-1 gap-0.5">
                    <ThemedText type="smallBold" numberOfLines={1}>
                      {product.name}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {product.quantitySold} sold · {formatMoney(product.revenueMinor)}
                    </ThemedText>
                  </View>
                  <ThemedText
                    type="small"
                    themeColor="success"
                    style={{ fontFamily: Montserrat.bold }}>
                    +{formatMoney(product.profitMinor)}
                  </ThemedText>
                </View>
              ))}
            </View>
          )}
        </Card>

        <Card title={`Low stock (${summary.lowStockCount})`} icon="alert">
          {lowStock.length === 0 ? (
            <EmptyLine text="Everything is above its threshold." />
          ) : (
            <View className="gap-2.5">
              {lowStock.slice(0, 6).map((product) => (
                <View key={product.id} className="flex-row items-center gap-3">
                  <View
                    className="h-7 w-7 items-center justify-center rounded-full"
                    style={{ backgroundColor: 'rgba(217, 119, 6, 0.16)' }}>
                    <MaterialCommunityIcons name="alert" size={15} color={theme.warning} />
                  </View>
                  <View className="flex-1 gap-0.5">
                    <ThemedText type="smallBold" numberOfLines={1}>
                      {product.name}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      Alert at {product.lowStockThreshold} {product.unit}
                    </ThemedText>
                  </View>
                  <ThemedText type="smallBold" themeColor="danger">
                    {product.quantity} {product.unit}
                  </ThemedText>
                </View>
              ))}
            </View>
          )}
        </Card>

        <Pressable
          onPress={() => router.push('/reports/history')}
          accessibilityRole="button"
          className="flex-row items-center gap-3 rounded-card border p-4 active:opacity-70"
          style={{ backgroundColor: theme.card, borderColor: theme.border }}>
          <View
            className="h-10 w-10 items-center justify-center rounded-xl"
            style={{ backgroundColor: theme.backgroundElement }}>
            <MaterialCommunityIcons name="history" size={20} color={theme.primary} />
          </View>
          <ThemedText type="smallBold" className="flex-1 text-[15px]">
            Sales history
          </ThemedText>
          <MaterialCommunityIcons name="chevron-right" size={22} color={theme.textSecondary} />
        </Pressable>
      </ScrollView>
    </ThemedView>
  );
}

function StatCard({
  icon,
  label,
  value,
  tint,
  tintFg,
  valueColor,
  basis,
}: {
  icon: IconName;
  label: string;
  value: string;
  tint: string;
  tintFg: string;
  valueColor?: string;
  basis: string;
}) {
  const theme = useTheme();

  return (
    <View
      className="grow gap-3 rounded-card border p-4 shadow-card"
      style={{ flexBasis: basis, backgroundColor: theme.card, borderColor: theme.border }}>
      <View className="h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: tint }}>
        <MaterialCommunityIcons name={icon} size={18} color={tintFg} />
      </View>
      <View className="gap-0.5">
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
        <Text
          className="text-xl"
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{ color: valueColor ?? theme.text, fontFamily: Montserrat.bold }}>
          {value}
        </Text>
      </View>
    </View>
  );
}

function Card({
  title,
  icon,
  children,
}: {
  title: string;
  icon: IconName;
  children: React.ReactNode;
}) {
  const theme = useTheme();

  return (
    <View
      className="gap-3 rounded-card border p-4 shadow-card"
      style={{ backgroundColor: theme.card, borderColor: theme.border }}>
      <View className="flex-row items-center gap-2">
        <MaterialCommunityIcons name={icon} size={16} color={theme.primary} />
        <ThemedText type="smallBold" className="text-[15px]">
          {title}
        </ThemedText>
      </View>
      {children}
    </View>
  );
}

function EmptyLine({ text }: { text: string }) {
  return (
    <ThemedText type="small" themeColor="textSecondary">
      {text}
    </ThemedText>
  );
}
