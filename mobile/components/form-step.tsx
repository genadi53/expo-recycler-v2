import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { colors } from "@/components/theme";

/**
 * One numbered step of a form. The number turns into a check once `done`, and a rail
 * joins it to the next step (omit the rail on the `last` one).
 */
export function FormStep({
  number,
  title,
  optional,
  done,
  last,
  error,
  children,
}: {
  number: number;
  title: string;
  optional?: boolean;
  done: boolean;
  last?: boolean;
  error?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.step}>
      <View style={styles.rail}>
        <View
          style={[styles.badge, done && styles.badgeDone]}
          accessibilityLabel={done ? t("submit.stepDone", { number }) : undefined}
        >
          {done ? (
            <Ionicons name="checkmark" size={16} color={colors.card} />
          ) : (
            <Text style={styles.badgeText}>{number}</Text>
          )}
        </View>
        {last ? null : <View style={[styles.railLine, done && styles.railLineDone]} />}
      </View>
      <View style={[styles.body, last && styles.bodyLast]}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          {optional ? <Text style={styles.optional}>{t("submit.optional")}</Text> : null}
        </View>
        {children}
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: "row", gap: 14 },
  rail: { alignItems: "center", width: 30 },
  badge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: colors.green,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeDone: { backgroundColor: colors.green },
  badgeText: { color: colors.green, fontWeight: "800" },
  railLine: { flex: 1, width: 2, backgroundColor: colors.line, marginVertical: 4 },
  railLineDone: { backgroundColor: colors.green },
  body: { flex: 1, gap: 10, paddingBottom: 26 },
  bodyLast: { paddingBottom: 0 },
  header: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, minHeight: 30 },
  title: { fontSize: 17, fontWeight: "700", color: colors.ink },
  optional: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.muted,
    backgroundColor: colors.line,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: "hidden",
  },
  error: { color: colors.danger, fontSize: 13 },
});
