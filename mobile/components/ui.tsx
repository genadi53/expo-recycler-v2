import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type TextInputProps,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { categoryAccent, colors, serif } from "@/components/theme";
import { absoluteApiUrl } from "@/lib/api";
import { categoryLabel } from "@/lib/format";
import type { ItemSummary } from "@/lib/types";

const pointer = Platform.OS === "web" ? ({ cursor: "pointer" } as const) : null;

/** Space kept above a pinned field so it doesn't touch the top bar. */
const PIN_GAP = 12;

type ScreenScroll = {
  pin: (target: View | null) => void;
  unpin: (target: View | null) => void;
};

const ScreenScrollContext = createContext<ScreenScroll | null>(null);

/**
 * Scrolls a field to the top of its Screen while it has focus, so the keyboard can't cover it
 * or the results that drop down under it. Put `ref` on the block to pin and spread the focus
 * handlers onto its TextInput. Outside a scrolling Screen it does nothing.
 */
export function usePinOnFocus() {
  const screen = useContext(ScreenScrollContext);
  const ref = useRef<View>(null);
  const onFocus = useCallback(() => screen?.pin(ref.current), [screen]);
  const onBlur = useCallback(() => screen?.unpin(ref.current), [screen]);
  return { ref, onFocus, onBlur };
}

function useScreenScroll() {
  const scrollRef = useRef<ScrollView>(null);
  const contentRef = useRef<View>(null);
  const pinned = useRef<View | null>(null);
  // Spacer under the content while a field is pinned, so even the last field can reach the top.
  const [pinSpace, setPinSpace] = useState(0);
  const { height } = useWindowDimensions();

  const scrollToPinned = useCallback(() => {
    const target = pinned.current;
    const content = contentRef.current;
    if (!target || !content) return;
    target.measureLayout(
      content,
      (_x, y) => scrollRef.current?.scrollTo({ y: Math.max(0, y - PIN_GAP), animated: true }),
      () => {},
    );
  }, []);

  const value = useMemo<ScreenScroll>(
    () => ({
      pin: (target) => {
        pinned.current = target;
        setPinSpace(height);
        // Wait a frame so the spacer is laid out before scrolling past the old content end.
        requestAnimationFrame(scrollToPinned);
      },
      unpin: (target) => {
        if (pinned.current !== target) return;
        pinned.current = null;
        setPinSpace(0);
      },
    }),
    [height, scrollToPinned],
  );

  // The keyboard resizes the screen (and Android scrolls the focused input itself) as it opens.
  useEffect(() => {
    const sub = Keyboard.addListener("keyboardDidShow", scrollToPinned);
    return () => sub.remove();
  }, [scrollToPinned]);

  return { scrollRef, contentRef, pinSpace, value };
}

export function Screen({
  title,
  back,
  children,
  footer,
  scroll = true,
}: {
  title?: string;
  back?: boolean;
  children: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { scrollRef, contentRef, pinSpace, value } = useScreenScroll();
  return (
    <KeyboardAvoidingView
      style={[styles.screen, { paddingTop: insets.top }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {title ? <TopBar title={title} back={back} /> : null}
      {scroll ? (
        <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled">
          <ScreenScrollContext.Provider value={value}>
            <View ref={contentRef} style={styles.content}>
              {children}
            </View>
          </ScreenScrollContext.Provider>
          {pinSpace ? <View style={{ height: pinSpace }} /> : null}
        </ScrollView>
      ) : (
        <View style={styles.fill}>{children}</View>
      )}
      {footer ? <View style={{ paddingBottom: Math.max(insets.bottom, 10) }}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );
}

export function TopBar({ title, back }: { title: string; back?: boolean }) {
  const { t } = useTranslation();
  return (
    <View style={styles.topBar}>
      {back ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("common.goBack")}
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
          style={[styles.iconButton, pointer]}
          hitSlop={8}
        >
          <Ionicons name="chevron-back" size={22} color={colors.ink} />
        </Pressable>
      ) : (
        <View style={styles.iconButton} />
      )}
      <Text style={styles.topTitle}>{title}</Text>
      <View style={styles.iconButton} />
    </View>
  );
}

export function Button({
  label,
  onPress,
  disabled,
  loading,
  tone = "primary",
  testID,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  tone?: "primary" | "secondary" | "quiet";
  testID?: string;
}) {
  const blocked = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      testID={testID}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        tone === "secondary" && styles.buttonSecondary,
        tone === "quiet" && styles.buttonQuiet,
        blocked && styles.buttonDisabled,
        pressed && !blocked && styles.pressed,
        pointer,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={tone === "primary" ? "#fffdf8" : colors.green} />
      ) : (
        <Text style={[styles.buttonText, tone !== "primary" && styles.buttonTextDark]}>{label}</Text>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

export function Input(props: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      {...props}
      style={[styles.input, props.multiline && styles.inputMulti, props.style]}
    />
  );
}

export function Chip({
  label,
  selected,
  onPress,
  testID,
  icon,
  iconColor,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  /** Icon colour while unselected; a selected chip uses its text colour. */
  iconColor?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      testID={testID}
      onPress={onPress}
      style={[styles.chip, icon && styles.chipWithIcon, selected && styles.chipOn, pointer]}
    >
      {icon ? <Ionicons name={icon} size={16} color={selected ? colors.card : (iconColor ?? colors.ink)} /> : null}
      <Text style={[styles.chipText, selected && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

export function LoadingState({ label }: { label: string }) {
  return (
    <View style={styles.state} testID="loading-state">
      <ActivityIndicator color={colors.green} size="large" />
      <Text style={styles.stateTitle}>{label}</Text>
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.state} testID="error-state">
      <View style={[styles.stateIcon, { backgroundColor: colors.dangerSoft }]}>
        <Ionicons name="cloud-offline-outline" size={28} color={colors.danger} />
      </View>
      <Text style={styles.stateTitle}>{t("errors.somethingWrong")}</Text>
      <Text style={styles.stateBody}>{message}</Text>
      {onRetry ? <Button label={t("common.tryAgain")} onPress={onRetry} /> : null}
    </View>
  );
}

export function EmptyState({
  title,
  body,
  actionLabel,
  onAction,
  icon = "leaf-outline",
}: {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <View style={styles.state} testID="empty-state">
      <View style={[styles.stateIcon, { backgroundColor: colors.greenSoft }]}>
        <Ionicons name={icon} size={28} color={colors.green} />
      </View>
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateBody}>{body}</Text>
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

export function ItemRow({ item, onPress }: { item: ItemSummary; onPress: () => void }) {
  const { t } = useTranslation();
  const accent = categoryAccent[item.categoryId] ?? colors.green;
  const imageUri = absoluteApiUrl(item.imageUrl);
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.itemRow, pressed && styles.pressed, pointer]}>
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          style={styles.itemThumb}
          accessibilityLabel={t("item.picture", { name: item.name })}
        />
      ) : (
        <View style={[styles.accent, { backgroundColor: accent }]} />
      )}
      <View style={styles.itemCopy}>
        <Text style={styles.itemName}>{item.name}</Text>
        <Text style={styles.itemSummary} numberOfLines={2}>
          {item.summary}
        </Text>
        <Text style={styles.itemMeta}>{categoryLabel(item.categoryId, item.categoryName)}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

export function Banner({
  tone,
  title,
  body,
}: {
  tone: "good" | "bad" | "note";
  title: string;
  body?: string;
}) {
  const palette =
    tone === "bad"
      ? { bg: colors.dangerSoft, fg: colors.danger }
      : tone === "note"
        ? { bg: colors.terraSoft, fg: colors.terra }
        : { bg: colors.greenSoft, fg: colors.greenDark };
  return (
    <View style={[styles.banner, { backgroundColor: palette.bg }]}>
      <Text style={[styles.bannerTitle, { color: palette.fg }]}>{title}</Text>
      {body ? <Text style={[styles.bannerBody, { color: palette.fg }]}>{body}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  fill: { flex: 1 },
  content: { padding: 20, paddingBottom: 32, gap: 16 },
  topBar: {
    minHeight: 52,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  topTitle: { flex: 1, textAlign: "center", fontFamily: serif, fontSize: 20, color: colors.ink },
  iconButton: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  button: {
    backgroundColor: colors.green,
    minHeight: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  buttonSecondary: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.green },
  buttonQuiet: { backgroundColor: "transparent" },
  buttonDisabled: { opacity: 0.55 },
  buttonText: { color: "#fffdf8", fontSize: 16, fontWeight: "700" },
  buttonTextDark: { color: colors.greenDark },
  pressed: { opacity: 0.82 },
  field: { gap: 6 },
  label: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    color: colors.muted,
  },
  fieldError: { color: colors.danger, fontSize: 13 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.ink,
  },
  inputMulti: { minHeight: 96, textAlignVertical: "top" },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipWithIcon: { flexDirection: "row", alignItems: "center", gap: 6 },
  chipOn: { backgroundColor: colors.green, borderColor: colors.green },
  chipText: { color: colors.ink, fontWeight: "600" },
  chipTextOn: { color: "#fffdf8" },
  state: { alignItems: "center", gap: 10, paddingVertical: 28, paddingHorizontal: 12 },
  stateIcon: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center" },
  stateTitle: { fontFamily: serif, fontSize: 26, color: colors.ink, textAlign: "center" },
  stateBody: { color: colors.muted, fontSize: 16, lineHeight: 22, textAlign: "center" },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
  },
  accent: { width: 8, alignSelf: "stretch", borderRadius: 8 },
  itemThumb: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: colors.line,
  },
  itemCopy: { flex: 1, gap: 2 },
  itemName: { fontSize: 17, fontWeight: "700", color: colors.ink },
  itemSummary: { color: colors.muted, fontSize: 14, lineHeight: 19 },
  itemMeta: { color: colors.terra, fontSize: 12, fontWeight: "700", marginTop: 4 },
  banner: { borderRadius: 14, padding: 14, gap: 4 },
  bannerTitle: { fontWeight: "700", fontSize: 15 },
  bannerBody: { fontSize: 14, lineHeight: 20 },
});
