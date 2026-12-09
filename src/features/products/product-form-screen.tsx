import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { getRepositories } from '@/data';
import {
  formatMoney,
  toMajor,
  toMinor,
  type Category,
  type Product,
  type UUID,
} from '@/domain';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useSession } from '@/store/session';

type AdjustReason = 'restock' | 'adjustment' | 'return';

const REASONS: { value: AdjustReason; label: string }[] = [
  { value: 'restock', label: 'Restock' },
  { value: 'adjustment', label: 'Correction' },
  { value: 'return', label: 'Return' },
];

export function ProductFormScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { id, barcode: barcodeParam } = useLocalSearchParams<{ id?: string; barcode?: string }>();
  const user = useSession((s) => s.user);

  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  const [name, setName] = useState('');
  const [barcode, setBarcode] = useState('');
  const [categoryId, setCategoryId] = useState<UUID | null>(null);
  const [cost, setCost] = useState('');
  const [selling, setSelling] = useState('');
  const [unit, setUnit] = useState('pcs');
  const [threshold, setThreshold] = useState('0');
  const [quantity, setQuantity] = useState('0');

  const [newCategoryOpen, setNewCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const [adjustDelta, setAdjustDelta] = useState('');
  const [adjustReason, setAdjustReason] = useState<AdjustReason>('restock');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const isEdit = product !== null;

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const repos = getRepositories();
      try {
        const cats = await repos.products.listCategories();
        if (!cancelled) setCategories(cats);

        if (id) {
          const existing = await repos.products.getById(id);
          if (cancelled) return;
          if (!existing) {
            router.back();
            return;
          }
          setProduct(existing);
          setName(existing.name);
          setBarcode(existing.barcode ?? '');
          setCategoryId(existing.categoryId);
          setCost(String(toMajor(existing.costPriceMinor)));
          setSelling(String(toMajor(existing.sellingPriceMinor)));
          setUnit(existing.unit);
          setThreshold(String(existing.lowStockThreshold));
        } else if (barcodeParam) {
          // Arrived from "no product matches this barcode" — prefill it.
          setBarcode(barcodeParam);
        }
      } catch (error) {
        console.error('Failed to load product form', error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id, barcodeParam, router]);

  const parseMoney = (value: string): number | null => {
    const cleaned = value.replace(/[^0-9.]/g, '');
    if (!cleaned) return null;
    const parsed = Number(cleaned);
    if (Number.isNaN(parsed) || parsed < 0) return null;
    return toMinor(parsed);
  };

  const validate = (): { costMinor: number; sellMinor: number; thresholdValue: number } | null => {
    const next: Record<string, string> = {};

    if (!name.trim()) next.name = 'Name is required';

    const costMinor = cost.trim() ? parseMoney(cost) : 0;
    const sellMinor = parseMoney(selling);
    if (costMinor === null) next.cost = 'Enter a valid amount';
    if (sellMinor === null) next.selling = 'Enter a valid amount';

    const thresholdValue = Number(threshold);
    if (!Number.isInteger(thresholdValue) || thresholdValue < 0) {
      next.threshold = 'Enter a whole number ≥ 0';
    }

    if (!isEdit) {
      const opening = Number(quantity);
      if (!Number.isInteger(opening) || opening < 0) {
        next.quantity = 'Enter a whole number ≥ 0';
      }
    }

    setErrors(next);
    if (Object.keys(next).length > 0) return null;

    return { costMinor: costMinor ?? 0, sellMinor: sellMinor ?? 0, thresholdValue };
  };

  const onSave = async () => {
    const valid = validate();
    if (!valid) return;

    setBusy(true);
    setErrors({});
    try {
      const repos = getRepositories();
      const payload = {
        name: name.trim(),
        barcode: barcode.trim() || null,
        categoryId,
        costPriceMinor: valid.costMinor,
        sellingPriceMinor: valid.sellMinor,
        lowStockThreshold: valid.thresholdValue,
        unit: unit.trim() || 'pcs',
      };

      if (product) {
        await repos.products.update(product.id, payload);
      } else {
        await repos.products.create({
          ...payload,
          quantity: Number(quantity) || 0,
        });
      }
      router.back();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save';
      setErrors({
        form: message.includes('products.barcode')
          ? 'That barcode is already used by another product'
          : message,
      });
    } finally {
      setBusy(false);
    }
  };

  const onDelete = () => {
    if (!product) return;
    Alert.alert(
      'Delete product',
      `Delete "${product.name}"? Past sales keep their records.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                await getRepositories().products.delete(product.id);
                router.back();
              } catch (error) {
                console.error('Failed to delete product', error);
              }
            })();
          },
        },
      ],
    );
  };

  const onAddCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    try {
      const created = await getRepositories().products.createCategory(trimmed);
      setCategories((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name)),
      );
      setCategoryId(created.id);
      setNewCategoryName('');
      setNewCategoryOpen(false);
    } catch (error) {
      console.error('Failed to create category', error);
    }
  };

  const onAdjustStock = async () => {
    if (!product || !user) return;

    const delta = Number(adjustDelta);
    if (!Number.isInteger(delta) || delta === 0) {
      setErrors((prev) => ({ ...prev, adjust: 'Enter a non-zero whole number' }));
      return;
    }

    setErrors((prev) => {
      const next = { ...prev };
      delete next.adjust;
      return next;
    });
    setBusy(true);
    try {
      const updated = await getRepositories().products.adjustStock({
        productId: product.id,
        delta,
        reason: adjustReason,
        userId: user.id,
      });
      setProduct(updated);
      setAdjustDelta('');
    } catch (error) {
      setErrors((prev) => ({
        ...prev,
        adjust: error instanceof Error ? error.message : 'Failed to adjust stock',
      }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ title: isEdit ? 'Edit product' : 'New product' }} />

      <ScrollView contentContainerStyle={styles.form}>
        <TextField
          label="Product name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Indomie 70g"
          error={errors.name}
        />
        <TextField
          label="Barcode"
          value={barcode}
          onChangeText={setBarcode}
          autoCapitalize="none"
          keyboardType="numbers-and-punctuation"
          placeholder="Scan or type (optional)"
          error={errors.barcode}
        />

        <View style={styles.fieldGroup}>
          <ThemedText type="smallBold" style={styles.fieldLabel}>
            Category
          </ThemedText>
          <View style={styles.chipRow}>
            {categories.map((category) => (
              <Chip
                key={category.id}
                label={category.name}
                active={categoryId === category.id}
                onPress={() =>
                  setCategoryId((current) => (current === category.id ? null : category.id))
                }
              />
            ))}
            <Chip
              label={newCategoryOpen ? 'Cancel' : '+ New'}
              active={newCategoryOpen}
              onPress={() => setNewCategoryOpen((v) => !v)}
            />
          </View>
          {newCategoryOpen ? (
            <View style={styles.newCategoryRow}>
              <View style={styles.newCategoryInput}>
                <TextField
                  label="New category"
                  value={newCategoryName}
                  onChangeText={setNewCategoryName}
                  placeholder="e.g. Beverages"
                />
              </View>
              <Button title="Add" onPress={onAddCategory} style={styles.addButton} />
            </View>
          ) : null}
        </View>

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <TextField
              label="Cost price (₦)"
              value={cost}
              onChangeText={setCost}
              keyboardType="decimal-pad"
              placeholder="0.00"
              error={errors.cost}
            />
          </View>
          <View style={styles.col}>
            <TextField
              label="Selling price (₦)"
              value={selling}
              onChangeText={setSelling}
              keyboardType="decimal-pad"
              placeholder="0.00"
              error={errors.selling}
            />
          </View>
        </View>

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <TextField
              label="Unit"
              value={unit}
              onChangeText={setUnit}
              placeholder="pcs"
            />
          </View>
          <View style={styles.col}>
            <TextField
              label="Low-stock alert at"
              value={threshold}
              onChangeText={setThreshold}
              keyboardType="number-pad"
              placeholder="0"
              error={errors.threshold}
            />
          </View>
        </View>

        {!isEdit ? (
          <TextField
            label="Opening quantity"
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="number-pad"
            placeholder="0"
            error={errors.quantity}
          />
        ) : null}

        {errors.form ? (
          <ThemedText type="small" themeColor="danger">
            {errors.form}
          </ThemedText>
        ) : null}

        <Button title={isEdit ? 'Save changes' : 'Create product'} onPress={onSave} loading={busy} />

        {isEdit && product ? (
          <View style={[styles.stockCard, { backgroundColor: theme.backgroundElement }]}>
            <View style={styles.stockHeader}>
              <ThemedText type="smallBold">Current stock</ThemedText>
              <ThemedText
                type="smallBold"
                themeColor={product.quantity <= product.lowStockThreshold ? 'danger' : 'text'}>
                {product.quantity} {product.unit}
              </ThemedText>
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              Cost {formatMoney(product.costPriceMinor)} · Price{' '}
              {formatMoney(product.sellingPriceMinor)}
            </ThemedText>

            <View style={styles.chipRow}>
              {REASONS.map((reason) => (
                <Chip
                  key={reason.value}
                  label={reason.label}
                  active={adjustReason === reason.value}
                  onPress={() => setAdjustReason(reason.value)}
                />
              ))}
            </View>

            <View style={styles.adjustRow}>
              <View style={styles.adjustInput}>
                <TextField
                  label="Change (e.g. 10 or -2)"
                  value={adjustDelta}
                  onChangeText={setAdjustDelta}
                  keyboardType="number-pad"
                  placeholder="0"
                  error={errors.adjust ?? null}
                />
              </View>
              <Button
                title="Apply"
                variant="secondary"
                onPress={onAdjustStock}
                style={styles.addButton}
              />
            </View>
          </View>
        ) : null}

        {isEdit ? (
          <Button title="Delete product" variant="danger" onPress={onDelete} />
        ) : null}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  form: {
    padding: Spacing.four,
    gap: Spacing.three,
    paddingBottom: Spacing.six,
  },
  fieldGroup: {
    gap: Spacing.two,
  },
  fieldLabel: {
    marginLeft: Spacing.one,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  newCategoryRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
  },
  newCategoryInput: {
    flex: 1,
  },
  addButton: {
    minHeight: 48,
  },
  twoCol: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  col: {
    flex: 1,
  },
  stockCard: {
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.two,
  },
  stockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  adjustRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
  },
  adjustInput: {
    flex: 1,
  },
});
