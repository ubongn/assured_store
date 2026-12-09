import { StyleSheet, Text, View } from 'react-native';

import { formatMoney, shortDayLabel } from '@/domain';
import { Montserrat } from '@/constants/theme';

export type BarDatum = {
  /** "YYYY-MM-DD" */
  date: string;
  valueMinor: number;
};

type Props = {
  data: BarDatum[];
  color: string;
  labelColor: string;
};

/** Lightweight revenue bar chart — no chart library needed. */
export function BarChart({ data, color, labelColor }: Props) {
  const max = Math.max(...data.map((d) => d.valueMinor), 1);
  // Show ~7 labels max regardless of range length.
  const labelStep = Math.max(1, Math.ceil(data.length / 7));

  return (
    <View>
      <Text style={[styles.maxLabel, { color: labelColor }]}>
        max {formatMoney(max)}
      </Text>
      <View style={styles.row}>
        {data.map((datum, index) => (
          <View key={datum.date} style={styles.column}>
            <View style={styles.track}>
              <View
                style={[
                  styles.bar,
                  {
                    backgroundColor: color,
                    height: `${Math.max((datum.valueMinor / max) * 100, datum.valueMinor > 0 ? 4 : 0)}%`,
                  },
                ]}
              />
            </View>
            <Text style={[styles.label, { color: labelColor }]} numberOfLines={1}>
              {index % labelStep === 0 ? shortDayLabel(datum.date) : ''}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  maxLabel: {
    fontSize: 11,
    textAlign: 'right',
    marginBottom: 4,
    fontFamily: Montserrat.regular,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    height: 140,
  },
  column: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  track: {
    width: '100%',
    flex: 1,
    justifyContent: 'flex-end',
  },
  bar: {
    width: '100%',
    borderRadius: 3,
    minHeight: 0,
  },
  label: {
    fontSize: 10,
    marginTop: 4,
    fontFamily: Montserrat.regular,
  },
});
