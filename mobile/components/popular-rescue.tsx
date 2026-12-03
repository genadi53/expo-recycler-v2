import { colors, serif } from "@/components/theme";
import { api } from "@/lib/api";
import { useQuery } from "@/lib/use-query";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

const pointer = Platform.OS === "web" ? ({ cursor: "pointer" } as const) : null;

/**
 * Home's "Popular to rescue": the most-used Items as chips, each opening its Item page.
 * Hides itself while loading, on error, or when the catalog is empty.
 */
export function PopularRescue({ limit = 8, testID = "popular-rescue" }: { limit?: number; testID?: string }) {
  const { t } = useTranslation();
  const { status, data } = useQuery(`popular-items:${limit}`, () => api.popularItems(limit));
  if (status !== "ready" || !data || data.items.length === 0) return null;

  return (
    <View style={styles.section} testID={testID}>
      <View style={styles.head}>
        <Text style={styles.heading} accessibilityRole="header">
          {t("home.popularTitle")}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("home.popularSeeAll")}
          onPress={() => router.push("/browse" as Href)}
          style={({ pressed }) => [styles.seeAll, pressed && styles.pressed, pointer]}
          testID={`${testID}-see-all`}
        >
          <Text style={styles.seeAllText}>{t("home.seeAll")}</Text>
          <Ionicons name="arrow-forward" size={16} color={colors.green} />
        </Pressable>
      </View>
      <View style={styles.chips}>
        {data.items.map((item) => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={item.name}
            onPress={() => router.push(`/item/${item.id}` as Href)}
            style={({ pressed }) => [styles.chip, pressed && styles.pressed, pointer]}
            testID={`${testID}-${item.id}`}
          >
            <Text style={styles.chipText}>{item.name}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10, marginTop: 8 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  heading: { flexShrink: 1, fontFamily: serif, fontSize: 24, color: colors.ink },
  seeAll: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 44, paddingHorizontal: 2 },
  seeAllText: { fontSize: 15, fontWeight: "700", color: colors.green },
  pressed: { opacity: 0.82 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
  },
  chipText: { fontSize: 15, fontWeight: "600", color: colors.ink },
});
