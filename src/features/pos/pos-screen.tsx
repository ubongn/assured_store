import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';

import { getRepositories } from '@/data';
import { cartSubtotalMinor, useCart } from '@/store/cart';
import { formatMoney, type Product } from '@/domain';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { Montserrat } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLoadDemoData } from '@/features/settings/use-load-demo-data';
import { CheckoutModal } from './checkout-modal';

export function PosScreen() {
  const router = useRouter();
  const theme = useTheme();
  const onLoadDemoData = useLoadDemoData();

  const lines = useCart((s) => s.lines);
  const add = useCart((s) => s.add);
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);

  const [search, setSearch] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const items = await getRepositories().products.list({
        search: search.trim() || undefined,
      });
      setProducts(items);
    } catch (error) {
      console.error('Failed to load products for POS', error);
    }
  }, [search]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const subtotal = cartSubtotalMinor(lines);
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <ThemedView className="flex-1">
      <View className="flex-row items-end gap-2 px-4 pt-3">
        <View className="flex-1">
          <TextField
            label="Search"
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
            placeholder="Name or barcode"
          />
        </View>
        <Pressable
          onPress={() => router.push('/scan')}
          accessibilityRole="button"
          accessibilityLabel="Scan barcode"
          className="h-12 w-12 items-center justify-center rounded-xl active:opacity-75"
          style={{ backgroundColor: theme.backgroundElement }}>
          <MaterialCommunityIcons name="barcode-scan" size={24} color={theme.primary} />
        </Pressable>
      </View>

      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        contentContainerClassName="gap-2 px-4 py-3 pb-6"
        renderItem={({ item }) => (
          <Pressable
            onPress={() => add(item)}
            disabled={item.quantity <= 0}
            className="flex-row items-center gap-3 rounded-card border p-3.5 disabled:opacity-50 active:opacity-70"
            style={{ backgroundColor: theme.card, borderColor: theme.border }}>
            <View className="flex-1 gap-0.5">
              <ThemedText type="smallBold" className="text-[15px]" numberOfLines={1}>
                {item.name}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {formatMoney(item.sellingPriceMinor)}
              </ThemedText>
            </View>
            <ThemedText
              type="small"
              themeColor={item.quantity <= 0 ? 'danger' : 'textSecondary'}>
              {item.quantity <= 0 ? 'Out of stock' : `${item.quantity} ${item.unit}`}
            </ThemedText>
            <MaterialCommunityIcons
              name="plus-circle-outline"
              size={22}
              color={item.quantity <= 0 ? theme.textSecondary : theme.primary}
            />
          </Pressable>
        )}
        ListEmptyComponent={
          <View className="items-center gap-3 pt-8">
            <View
              className="h-16 w-16 items-center justify-center rounded-full"
              style={{ backgroundColor: theme.backgroundElement }}>
              <MaterialCommunityIcons
                name={search.trim() ? 'magnify-close' : 'cart-off'}
                size={30}
                color={theme.textSecondary}
              />
            </View>
            <ThemedText themeColor="textSecondary" className="text-center">
              {search.trim()
                ? 'No products match your search.'
                : 'No products yet — load the sample catalogue or add your own.'}
            </ThemedText>
            {search.trim() ? null : (
              <View className="w-full max-w-[320px] gap-2">
                <Button title="Load demo data" onPress={onLoadDemoData} />
                <Button
                  title="Add products manually"
                  variant="secondary"
                  onPress={() => router.push('/products')}
                />
              </View>
            )}
          </View>
        }
      />

      <View
        className="gap-3 border-t px-4 pb-4 pt-3"
        style={{ backgroundColor: theme.card, borderTopColor: theme.border }}>
        {lines.length === 0 ? (
          <View
            className="items-center rounded-card border border-dashed py-4"
            style={{ borderColor: theme.border }}>
            <ThemedText themeColor="textSecondary" className="text-center">
              Tap a product to start a sale
            </ThemedText>
          </View>
        ) : (
          <>
            <ScrollView
              className="max-h-44"
              contentContainerClassName="gap-2"
              showsVerticalScrollIndicator={false}>
              {lines.map((line) => (
                <View
                  key={line.productId}
                  className="gap-1.5 rounded-xl p-2.5"
                  style={{ backgroundColor: theme.backgroundElement }}>
                  <View className="flex-row items-center justify-between gap-2">
                    <ThemedText type="smallBold" className="flex-1" numberOfLines={1}>
                      {line.name}
                    </ThemedText>
                    <ThemedText type="smallBold">
                      {formatMoney(line.unitPriceMinor * line.quantity)}
                    </ThemedText>
                  </View>

                  <View className="flex-row items-center justify-between">
                    <ThemedText type="small" themeColor="textSecondary">
                      {formatMoney(line.unitPriceMinor)} each
                    </ThemedText>

                    <View className="flex-row items-center gap-2">
                      <View
                        className="flex-row items-center gap-1 rounded-full px-1 py-0.5"
                        style={{ backgroundColor: theme.card }}>
                        <Pressable
                          onPress={() => setQuantity(line.productId, line.quantity - 1)}
                          accessibilityLabel={`Decrease ${line.name}`}
                          className="h-7 w-7 items-center justify-center rounded-full active:opacity-60"
                          style={{ backgroundColor: theme.backgroundElement }}>
                          <ThemedText type="smallBold">−</ThemedText>
                        </Pressable>
                        <Text
                          className="w-6 text-center text-sm"
                          style={{ color: theme.text, fontFamily: Montserrat.bold }}>
                          {line.quantity}
                        </Text>
                        <Pressable
                          onPress={() => setQuantity(line.productId, line.quantity + 1)}
                          disabled={line.quantity >= line.available}
                          accessibilityLabel={`Increase ${line.name}`}
                          className="h-7 w-7 items-center justify-center rounded-full active:opacity-60 disabled:opacity-40"
                          style={{ backgroundColor: theme.backgroundElement }}>
                          <ThemedText type="smallBold">+</ThemedText>
                        </Pressable>
                      </View>

                      <Pressable
                        onPress={() => remove(line.productId)}
                        accessibilityLabel={`Remove ${line.name}`}
                        hitSlop={8}
                        className="active:opacity-60">
                        <MaterialCommunityIcons
                          name="close-circle"
                          size={20}
                          color={theme.danger}
                        />
                      </Pressable>
                    </View>
                  </View>
                </View>
              ))}
            </ScrollView>

            <View
              className="flex-row items-end justify-between border-t pt-3"
              style={{ borderTopColor: theme.border }}>
              <View>
                <ThemedText type="small" themeColor="textSecondary">
                  {itemCount} item{itemCount === 1 ? '' : 's'}
                </ThemedText>
                <Text
                  className="text-[28px] leading-9"
                  style={{ color: theme.text, fontFamily: Montserrat.bold }}>
                  {formatMoney(subtotal)}
                </Text>
              </View>
              <Button
                title="Charge"
                className="min-w-[140px] rounded-full"
                onPress={() => setCheckoutOpen(true)}
              />
            </View>
          </>
        )}
      </View>

      <CheckoutModal visible={checkoutOpen} onClose={() => setCheckoutOpen(false)} />
    </ThemedView>
  );
}
