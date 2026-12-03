import { HomeActionCard, homeCardShadow } from "@/components/home-action-card";
import { useProfile } from "@/components/profile";
import { colors, serif } from "@/components/theme";
import type { ActivityDay } from "@/lib/types";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

const pointer = Platform.OS === "web" ? ({ cursor: "pointer" } as const) : null;

/** UTC date keys (YYYY-MM-DD) for the last 7 days, oldest first, matching the server's activity days. */
function lastSevenDays(activity: ActivityDay[]): { key: string; count: number }[] {
  const counts = new Map(activity.map((day) => [day.date, day.count]));
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Array.from({ length: 7 }, (_, index) => {
    const key = new Date(today - (6 - index) * 86_400_000).toISOString().slice(0, 10);
    return { key, count: counts.get(key) ?? 0 };
  });
}

/**
 * Home's "Your impact" card: points, reuses, Ideas shared and the last 7 days, opening My impact.
 * Without a profile it invites the person to pick a display name; while the snapshot loads or
 * fails it renders nothing, so home never shows a broken card.
 */
export function HomeImpact() {
  const { t } = useTranslation();
  const { ready, profile, snapshot } = useProfile();
  const week = useMemo(() => lastSevenDays(snapshot?.activity ?? []), [snapshot?.activity]);

  if (!ready) return null;

  if (!profile) {
    return (
      <HomeActionCard
        title={t("home.impactStartTitle")}
        body={t("home.impactStartBody")}
        icon="trophy-outline"
        onPress={() => router.push("/settings/account" as Href)}
        testID="home-impact-start"
      />
    );
  }

  if (!snapshot) return null;

  const weekTotal = week.reduce((sum, day) => sum + day.count, 0);
  const { reuses, ideasShared } = snapshot.counts;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("home.impactA11y", { points: snapshot.points, reuses, ideas: ideasShared })}
      onPress={() => router.push("/impact" as Href)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, pointer]}
      testID="home-impact"
    >
      <View style={styles.head}>
        <Text style={styles.label}>{t("home.impactTitle")}</Text>
        <Ionicons name="chevron-forward" size={20} color={colors.muted} />
      </View>

      <View style={styles.stats}>
        <View style={styles.pointsBlock}>
          <Text style={styles.points}>{snapshot.points}</Text>
          <Text style={styles.statLabel}>{t("home.impactPoints")}</Text>
        </View>
        <Stat value={reuses} label={t("home.impactReuses")} />
        <Stat value={ideasShared} label={t("home.impactIdeas")} />
      </View>

      <View style={styles.week}>
        <View style={styles.dots}>
          {week.map((day) => (
            <View key={day.key} style={[styles.dot, day.count > 0 && styles.dotActive]} />
          ))}
        </View>
        <Text style={styles.weekText}>
          {weekTotal === 1
            ? t("home.impactWeekOne", { count: weekTotal })
            : t("home.impactWeekOther", { count: weekTotal })}
        </Text>
      </View>
    </Pressable>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14,
    padding: 18,
    borderRadius: 20,
    backgroundColor: colors.card,
    ...homeCardShadow,
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  label: { fontSize: 13, fontWeight: "800", color: colors.muted, textTransform: "uppercase", letterSpacing: 0.6 },
  stats: { flexDirection: "row", alignItems: "flex-end", gap: 18 },
  pointsBlock: { flex: 1, minWidth: 0 },
  points: { fontFamily: serif, fontSize: 40, lineHeight: 44, color: colors.green },
  stat: { alignItems: "flex-start" },
  statValue: { fontSize: 22, fontWeight: "700", color: colors.ink },
  statLabel: { marginTop: 2, fontSize: 13, color: colors.muted },
  week: { flexDirection: "row", alignItems: "center", gap: 12 },
  dots: { flexDirection: "row", gap: 5 },
  dot: { width: 14, height: 14, borderRadius: 4, backgroundColor: colors.line },
  dotActive: { backgroundColor: colors.green },
  weekText: { flex: 1, fontSize: 13, color: colors.muted },
});
