import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';

import { getRepositories } from '@/data';
import { formatMoney, type Category, type Product, type UUID } from '@/domain';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { TabBar, type TabItem } from '@/components/ui/tab-bar';
import { TextField } from '@/components/ui/text-field';
import { useTheme } from '@/hooks/use-theme';
import { useLoadDemoData } from '@/features/settings/use-load-demo-data';

export function ProductsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const onLoadDemoData = useLoadDemoData();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<UUID | null>(null);
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const load = useCallback(async () => {
    try {
      const repos = getRepositories();
      const [items, cats] = await Promise.all([
        repos.products.list({
          search: search.trim() || undefined,
          categoryId: categoryId ?? undefined,
          lowStockOnly: lowStockOnly || undefined,
        }),
        repos.products.listCategories(),
      ]);
      setProducts(items);
      setCategories(cats);
      console.log(
        `[assured] products: ${items.length} loaded (search="${search}" categoryId=${categoryId ?? 'none'} lowStock=${lowStockOnly})`,
      );
    } catch (error) {
      console.error('Failed to load products', error);
    }
  }, [search, categoryId, lowStockOnly]);

  // Reload whenever the tab regains focus (e.g. returning from the form).
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const isFiltered = Boolean(search.trim() || lowStockOnly || categoryId);
  const activeFilter = lowStockOnly ? 'low' : (categoryId ?? 'all');

  const filterTabs: TabItem[] = [
    { key: 'all', label: 'All' },
    { key: 'low', label: 'Low stock' },
    ...categories.map((category) => ({ key: category.id, label: category.name })),
  ];

  // Tabs are mutually exclusive: All ↔ Low stock ↔ one category.
  const onFilterChange = (key: string) => {
    if (key === 'all') {
      setLowStockOnly(false);
      setCategoryId(null);
    } else if (key === 'low') {
      setLowStockOnly(true);
      setCategoryId(null);
    } else {
      setLowStockOnly(false);
      setCategoryId(key);
    }
  };

  return (
    <ThemedView className="flex-1">
      <View className="px-4 pt-3">
        <TextField
          label="Search"
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
          placeholder="Name or barcode"
        />
      </View>

      <View className="mt-3">
        <TabBar tabs={filterTabs} value={activeFilter} onChange={onFilterChange} />
      </View>

      <View className="flex-row items-center justify-between px-4 pb-1 pt-2">
        <ThemedText type="small" themeColor="textSecondary">
          {products.length} product{products.length === 1 ? '' : 's'}
        </ThemedText>
        {isFiltered ? (
          <Pressable
            onPress={() => {
              setSearch('');
              setLowStockOnly(false);
              setCategoryId(null);
            }}
            hitSlop={8}>
            <ThemedText type="small" themeColor="primary">
              Clear filters
            </ThemedText>
          </Pressable>
        ) : null}
      </View>

      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        contentContainerClassName="gap-2.5 px-4 pt-2 pb-24"
        renderItem={({ item }) => (
          <ProductRow
            product={item}
            onPress={() =>
              router.push({ pathname: '/products/form', params: { id: item.id } })
            }
          />
        )}
        ListEmptyComponent={
          <View className="items-center gap-3 pt-10">
            <View
              className="h-16 w-16 items-center justify-center rounded-full"
              style={{ backgroundColor: theme.backgroundElement }}>
              <MaterialCommunityIcons
                name={isFiltered ? 'magnify-close' : 'package-variant-closed'}
                size={30}
                color={theme.textSecondary}
              />
            </View>
            <ThemedText type="subtitle" className="text-2xl">
              {isFiltered ? 'No matches' : 'No products yet'}
            </ThemedText>
            <ThemedText themeColor="textSecondary" className="text-center">
              {isFiltered
                ? 'Try a different search or filter.'
                : 'Load the sample catalogue, or add your own products.'}
            </ThemedText>
            {isFiltered ? null : (
              <View className="mt-1 w-full max-w-[320px] gap-2">
                <Button title="Load demo data" onPress={onLoadDemoData} />
                <Button
                  title="Add a product"
                  variant="secondary"
                  onPress={() => router.push('/products/form')}
                />
              </View>
            )}
          </View>
        }
      />

      <Pressable
        onPress={() => router.push('/products/form')}
        accessibilityRole="button"
        accessibilityLabel="Add product"
        className="absolute bottom-6 right-6 h-14 w-14 items-center justify-center rounded-full shadow-lift active:opacity-85"
        style={{ backgroundColor: theme.primary }}>
        <MaterialCommunityIcons name="plus" size={30} color={theme.primaryText} />
      </Pressable>
    </ThemedView>
  );
}

function ProductRow({ product, onPress }: { product: Product; onPress: () => void }) {
  const theme = useTheme();
  const isLow = product.quantity <= product.lowStockThreshold;
  const isOut = product.quantity <= 0;

  const tileTint = isLow ? '#FEE2E2' : theme.backgroundElement;
  const tileIcon = isLow ? theme.danger : theme.primary;

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-3 rounded-card border p-3.5 active:opacity-70"
      style={{ backgroundColor: theme.card, borderColor: theme.border }}>
      <View
        className="h-11 w-11 items-center justify-center rounded-xl"
        style={{ backgroundColor: tileTint }}>
        <MaterialCommunityIcons name="package-variant" size={22} color={tileIcon} />
      </View>

      <View className="flex-1 gap-0.5">
        <ThemedText type="smallBold" className="text-[15px]" numberOfLines={1}>
          {product.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {formatMoney(product.sellingPriceMinor)}
          {product.barcode ? `  ·  ${product.barcode}` : ''}
        </ThemedText>
      </View>

      <View
        className="rounded-lg px-2.5 py-1.5"
        style={{ backgroundColor: isLow ? theme.danger : theme.backgroundElement }}>
        <ThemedText
          type="small"
          className="font-bold"
          style={{ color: isLow ? theme.primaryText : isOut ? theme.danger : theme.text }}>
          {isOut ? 'Out' : `${product.quantity} ${product.unit}`}
        </ThemedText>
      </View>
    </Pressable>
  );
}
