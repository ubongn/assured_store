import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { getRepositories } from '@/data';
import { ThemedText } from '@/components/themed-text';
import { Montserrat } from '@/constants/theme';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useCart } from '@/store/cart';

const BARCODE_TYPES = [
  'ean13',
  'ean8',
  'upc_a',
  'upc_e',
  'code39',
  'code93',
  'code128',
  'codabar',
  'qr',
] as const;

type Feedback = { kind: 'ok' | 'err'; text: string } | null;

export function ScanScreen() {
  const router = useRouter();
  const theme = useTheme();
  const add = useCart((s) => s.add);

  const [permission, requestPermission] = useCameraPermissions();
  const [feedback, setFeedback] = useState<Feedback>(null);

  // Ignore repeated scans of the same code for a moment.
  const lockedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const scheduleUnlock = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      lockedRef.current = false;
    }, 1200);
  };

  const handleScan = ({ data }: { data: string }) => {
    if (lockedRef.current || !data) return;
    lockedRef.current = true;

    void (async () => {
      try {
        const product = await getRepositories().products.getByBarcode(data);

        if (!product) {
          setFeedback({ kind: 'err', text: `No product matches barcode ${data}` });
        } else if (product.quantity <= 0) {
          setFeedback({ kind: 'err', text: `${product.name} is out of stock` });
        } else {
          add(product);
          setFeedback({ kind: 'ok', text: `Added ${product.name}` });
        }
      } catch (error) {
        console.error('Barcode lookup failed', error);
        setFeedback({ kind: 'err', text: 'Lookup failed — try again' });
      } finally {
        scheduleUnlock();
      }
    })();
  };

  if (!permission) {
    return <ThemedView style={styles.center} />;
  }

  if (!permission.granted) {
    return (
      <ThemedView style={styles.center}>
        <MaterialCommunityIcons name="barcode-scan" size={64} color={theme.textSecondary} />
        <ThemedText type="subtitle" style={styles.permissionTitle}>
          Camera access needed
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.permissionText}>
          Assured Store uses the camera to scan product barcodes.
        </ThemedText>
        <View style={styles.permissionActions}>
          <Button title="Allow camera" onPress={() => void requestPermission()} />
          <Button title="Not now" variant="secondary" onPress={() => router.back()} />
        </View>
      </ThemedView>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{
          barcodeTypes: [...BARCODE_TYPES],
        }}
        onBarcodeScanned={handleScan}
      />

      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.iconButton, { backgroundColor: 'rgba(0,0,0,0.5)' }]}
          accessibilityLabel="Close scanner">
          <MaterialCommunityIcons name="close" size={24} color="#fff" />
        </Pressable>
        <ThemedText style={styles.topTitle}>Scan barcode</ThemedText>
        <View style={styles.iconButtonSpacer} />
      </View>

      {/* Target frame */}
      <View style={styles.frameArea} pointerEvents="none">
        <View style={[styles.frame, { borderColor: theme.primary }]} />
      </View>

      {/* Feedback + hint */}
      <View style={styles.bottomArea} pointerEvents="none">
        {feedback ? (
          <View
            style={[
              styles.feedback,
              {
                backgroundColor:
                  feedback.kind === 'ok' ? theme.success : theme.danger,
              },
            ]}>
            <ThemedText type="smallBold" style={{ color: '#fff' }}>
              {feedback.text}
            </ThemedText>
          </View>
        ) : null}
        <ThemedText style={styles.hint}>Point the camera at a product barcode</ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  permissionTitle: {
    textAlign: 'center',
  },
  permissionText: {
    textAlign: 'center',
  },
  permissionActions: {
    gap: Spacing.two,
    alignSelf: 'stretch',
    maxWidth: 320,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.four,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonSpacer: {
    width: 44,
  },
  topTitle: {
    color: '#fff',
    fontFamily: Montserrat.semibold,
    fontSize: 16,
  },
  frameArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: {
    width: 260,
    height: 160,
    borderWidth: 3,
    borderRadius: Spacing.two,
  },
  bottomArea: {
    alignItems: 'center',
    gap: Spacing.three,
    paddingBottom: Spacing.six,
    paddingHorizontal: Spacing.four,
  },
  feedback: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
  },
  hint: {
    color: '#fff',
    fontSize: 14,
  },
});
