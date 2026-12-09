import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { getRepositories } from '@/data';
import type { SaleDetail } from '@/data/repositories';
import { shareReceiptPdf } from '@/services/receipts/receipt-service';
import { cartSubtotalMinor, useCart } from '@/store/cart';
import { formatMoney, toMinor, type PaymentMethod } from '@/domain';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { TextField } from '@/components/ui/text-field';
import { Montserrat } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useSession } from '@/store/session';

const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Card' },
  { value: 'transfer', label: 'Transfer' },
  { value: 'other', label: 'Other' },
];

type Props = {
  visible: boolean;
  onClose: () => void;
};

function parseAmount(value: string): number | null {
  const cleaned = value.replace(/[^0-9.]/g, '');
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  if (Number.isNaN(parsed) || parsed < 0) return null;
  return toMinor(parsed);
}

export function CheckoutModal({ visible, onClose }: Props) {
  const theme = useTheme();
  const user = useSession((s) => s.user);
  const lines = useCart((s) => s.lines);
  const clear = useCart((s) => s.clear);

  const [discount, setDiscount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [paid, setPaid] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [receipt, setReceipt] = useState<SaleDetail | null>(null);

  const subtotal = cartSubtotalMinor(lines);
  const discountMinor = discount.trim() ? (parseAmount(discount) ?? 0) : 0;
  const total = Math.max(0, subtotal - discountMinor);
  const paidMinor = paid.trim() ? (parseAmount(paid) ?? 0) : total;
  const change = Math.max(0, paidMinor - total);

  const reset = () => {
    setReceipt(null);
    setError(null);
    setDiscount('');
    setPaid('');
    setMethod('cash');
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const onComplete = async () => {
    if (!user) return;
    setError(null);

    if (discountMinor > subtotal) {
      setError('Discount cannot exceed the subtotal');
      return;
    }
    if (paidMinor < total) {
      setError('Amount paid is less than the total');
      return;
    }

    setBusy(true);
    try {
      const detail = await getRepositories().sales.create({
        lines: lines.map((line) => ({ productId: line.productId, quantity: line.quantity })),
        paymentMethod: method,
        amountPaidMinor: paidMinor,
        discountMinor,
        soldById: user.id,
      });
      setReceipt(detail);
      clear();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sale failed — nothing was recorded');
    } finally {
      setBusy(false);
    }
  };

  const onShare = async () => {
    if (!receipt) return;
    setSharing(true);
    try {
      await shareReceiptPdf(receipt);
    } catch (e) {
      console.error('Failed to share receipt', e);
      Alert.alert(
        'Could not share',
        e instanceof Error ? e.message : 'Sharing the receipt failed. Try Print instead.',
      );
    } finally {
      setSharing(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View className="flex-1 justify-end bg-black/50">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="w-full">
          <View
            className="max-h-[92%] gap-4 rounded-t-3xl px-5 pb-8 pt-3 shadow-lift"
            style={{ backgroundColor: theme.background }}>
            <View
              className="h-1 w-10 self-center rounded-full"
              style={{ backgroundColor: theme.border }}
            />

            {receipt ? (
              <View className="items-center gap-3 pb-2">
                <View
                  className="h-20 w-20 items-center justify-center rounded-full"
                  style={{ backgroundColor: 'rgba(22, 163, 74, 0.14)' }}>
                  <MaterialCommunityIcons name="check" size={44} color={theme.success} />
                </View>

                <ThemedText type="subtitle" className="text-[26px]">
                  Sale complete
                </ThemedText>

                <View
                  className="flex-row items-center gap-1.5 rounded-full px-3 py-1"
                  style={{ backgroundColor: theme.backgroundElement }}>
                  <MaterialCommunityIcons
                    name="receipt"
                    size={14}
                    color={theme.textSecondary}
                  />
                  <ThemedText type="small" themeColor="textSecondary">
                    {receipt.sale.receiptNumber}
                  </ThemedText>
                </View>

                <Text
                  className="text-4xl"
                  style={{ color: theme.text, fontFamily: Montserrat.bold }}>
                  {formatMoney(receipt.sale.totalMinor)}
                </Text>

                <View className="mt-2 w-full gap-2">
                  <Button
                    title="Share receipt (PDF)"
                    variant="secondary"
                    className="rounded-full"
                    onPress={onShare}
                    loading={sharing}
                  />
                  <Button
                    title="New sale"
                    className="rounded-full"
                    onPress={handleClose}
                  />
                </View>
              </View>
            ) : (
              <>
                <View className="items-center gap-0.5">
                  <ThemedText type="small" themeColor="textSecondary">
                    Amount due
                  </ThemedText>
                  <Text
                    className="text-[34px] leading-10"
                    style={{ color: theme.primary, fontFamily: Montserrat.bold }}>
                    {formatMoney(total)}
                  </Text>
                </View>

                <ScrollView
                  contentContainerClassName="gap-3"
                  keyboardShouldPersistTaps="handled">
                  <TextField
                    label="Discount (₦)"
                    value={discount}
                    onChangeText={setDiscount}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                  />

                  <View className="gap-2">
                    <ThemedText type="smallBold" className="ml-1">
                      Payment method
                    </ThemedText>
                    <View className="flex-row flex-wrap gap-2">
                      {METHODS.map((option) => (
                        <Chip
                          key={option.value}
                          label={option.label}
                          active={method === option.value}
                          onPress={() => setMethod(option.value)}
                        />
                      ))}
                    </View>
                  </View>

                  <TextField
                    label="Amount received (₦)"
                    value={paid}
                    onChangeText={setPaid}
                    keyboardType="decimal-pad"
                    placeholder={formatMoney(total)}
                  />

                  <View
                    className="flex-row items-center justify-between rounded-xl px-3.5 py-3"
                    style={{ backgroundColor: theme.backgroundElement }}>
                    <ThemedText type="small" themeColor="textSecondary">
                      Change due
                    </ThemedText>
                    <ThemedText type="smallBold" className="text-base">
                      {formatMoney(change)}
                    </ThemedText>
                  </View>

                  {error ? (
                    <View
                      className="flex-row items-center gap-2 rounded-xl px-3 py-2.5"
                      style={{ backgroundColor: 'rgba(220, 38, 38, 0.12)' }}>
                      <MaterialCommunityIcons
                        name="alert-circle"
                        size={18}
                        color={theme.danger}
                      />
                      <ThemedText type="small" themeColor="danger" className="flex-1">
                        {error}
                      </ThemedText>
                    </View>
                  ) : null}
                </ScrollView>

                <View className="gap-2">
                  <Button
                    title="Complete sale"
                    className="rounded-full"
                    onPress={onComplete}
                    loading={busy}
                  />
                  <Button title="Cancel" variant="secondary" className="rounded-full" onPress={handleClose} />
                </View>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
