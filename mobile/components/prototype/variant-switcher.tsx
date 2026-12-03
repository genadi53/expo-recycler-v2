/**
 * PROTOTYPE — throwaway. Floating bar that cycles `?variant=` on the current route.
 * Dev builds only (`__DEV__`). Delete once a variant is picked.
 */
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

export function VariantSwitcher({ variants, current }: { variants: { key: string; name: string }[]; current: string }) {
  const index = Math.max(
    0,
    variants.findIndex((v) => v.key === current),
  );

  function go(step: number) {
    const next = variants[(index + step + variants.length) % variants.length];
    router.setParams({ variant: next.key });
  }

  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    function onKey(event: KeyboardEvent) {
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (event.key === "ArrowLeft") go(-1);
      if (event.key === "ArrowRight") go(1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!__DEV__) return null;
  const v = variants[index];
  return (
    <View pointerEvents="box-none" style={styles.wrap}>
      <View style={styles.bar}>
        <Pressable onPress={() => go(-1)} hitSlop={10} style={styles.arrow} accessibilityLabel="Previous variant">
          <Ionicons name="chevron-back" size={18} color="#fff" />
        </Pressable>
        <Text style={styles.label}>
          {v.key} <Text style={styles.name}>({v.name})</Text>
        </Text>
        <Pressable onPress={() => go(1)} hitSlop={10} style={styles.arrow} accessibilityLabel="Next variant">
          <Ionicons name="chevron-forward" size={18} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 64,
    alignItems: "center",
    zIndex: 999,
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#111",
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 8,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 12,
  },
  arrow: { padding: 4 },
  label: { color: "#fff", fontWeight: "800", fontSize: 13 },
  name: { color: "#bbb", fontWeight: "500" },
});
