/**
 * PROTOTYPE — throwaway. Three structurally different looks for the Add item form,
 * switchable via `?variant=` on /submit?mode=item. Form state/logic stays in
 * AddItemForm (app/(tabs)/submit.tsx); these only render. New copy is hard-coded
 * English on purpose — translate when a winner is folded in.
 *
 * A  Photo first     — big photo hero, serif name, scrolling category rail, note tucked away
 * B  Numbered steps  — 1-2-3-4 checklist, category as icon tile grid, sticky progress footer
 * C  Live preview    — the item card updates as you type, fields in one grouped list
 */
import { Ionicons } from "@expo/vector-icons";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { categoryAccent, colors, serif } from "@/components/theme";
import { Banner, Button, Input } from "@/components/ui";
import { categoryLabel } from "@/lib/format";
import type { Category } from "@/lib/types";

export type AddItemFormModel = {
  categories: Category[];
  displayName: string;
  categoryId: string;
  setCategoryId: (id: string) => void;
  itemName: string;
  setItemName: (value: string) => void;
  matchLabel: string;
  nameTaken: boolean;
  disposalNote: string;
  setDisposalNote: (value: string) => void;
  picture: { uri: string } | null;
  pickPicture: () => void;
  removePicture: () => void;
  fieldErrors: Record<string, string>;
  formError: string;
  saving: boolean;
  publish: () => void;
};

/** What a variant renders: scrolling body plus an optional sticky footer. */
export type VariantView = { body: ReactNode; footer?: ReactNode };

export const ADD_ITEM_VARIANTS = [
  { key: "current", name: "Current" },
  { key: "A", name: "Photo first" },
  { key: "B", name: "Numbered steps" },
  { key: "C", name: "Live preview" },
];

const pointer = Platform.OS === "web" ? ({ cursor: "pointer" } as const) : null;

const CATEGORY_ICON: Record<string, keyof typeof Ionicons.glyphMap> = {
  food: "nutrition-outline",
  plastic: "water-outline",
  metal: "magnet-outline",
  glass: "wine-outline",
  paper: "newspaper-outline",
  other: "shapes-outline",
};
const iconFor = (id: string) => CATEGORY_ICON[id] ?? "cube-outline";
const accentFor = (id: string) => categoryAccent[id] ?? colors.green;

export function renderAddItemVariant(variant: string, form: AddItemFormModel): VariantView | null {
  if (variant === "A") return PhotoFirst(form);
  if (variant === "B") return NumberedSteps(form);
  if (variant === "C") return LivePreview(form);
  return null;
}

function StickyPublish({ form, caption }: { form: AddItemFormModel; caption?: ReactNode }) {
  const { t } = useTranslation();
  return (
    <View style={s.footer}>
      {caption}
      <Button label={t("submit.publish")} onPress={form.publish} loading={form.saving} disabled={form.nameTaken} />
    </View>
  );
}

function ErrorText({ text }: { text?: string }) {
  return text ? <Text style={s.error}>{text}</Text> : null;
}

/* ------------------------------------------------------------------ A: Photo first */

function PhotoFirst(form: AddItemFormModel): VariantView {
  return {
    body: <PhotoFirstBody form={form} />,
    footer: <PhotoFirstFooter form={form} />,
  };
}

function PhotoFirstBody({ form }: { form: AddItemFormModel }) {
  const { t } = useTranslation();
  const [noteOpen, setNoteOpen] = useState(Boolean(form.disposalNote));
  return (
    <View style={{ gap: 22 }}>
      {form.formError ? <Banner tone="bad" title={t("submit.couldNotPublish")} body={form.formError} /> : null}

      {form.picture ? (
        <View style={a.hero}>
          <Image source={{ uri: form.picture.uri }} style={StyleSheet.absoluteFill} />
          <View style={a.heroActions}>
            <Pressable onPress={form.pickPicture} style={[a.heroPill, pointer]}>
              <Ionicons name="camera-outline" size={16} color={colors.ink} />
              <Text style={a.heroPillText}>{t("submit.changePicture")}</Text>
            </Pressable>
            <Pressable
              onPress={form.removePicture}
              style={[a.heroPill, pointer]}
              accessibilityLabel={t("submit.removePicture")}
            >
              <Ionicons name="trash-outline" size={16} color={colors.danger} />
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          onPress={form.pickPicture}
          style={({ pressed }) => [a.hero, a.heroEmpty, pressed && s.pressed, pointer]}
        >
          <View style={a.cameraCircle}>
            <Ionicons name="camera" size={28} color={colors.green} />
          </View>
          <Text style={a.heroTitle}>Add a photo</Text>
          <Text style={s.hint}>{t("submit.pictureHint")}</Text>
        </Pressable>
      )}

      <View style={{ gap: 6 }}>
        <TextInput
          value={form.itemName}
          onChangeText={form.setItemName}
          placeholder="What is it?"
          placeholderTextColor={colors.muted}
          maxLength={80}
          style={a.nameInput}
        />
        {form.matchLabel ? <Text style={s.hint}>{form.matchLabel}</Text> : null}
        <ErrorText text={form.fieldErrors.item} />
      </View>

      <View style={{ gap: 10 }}>
        <Text style={a.sectionLabel}>Made of</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingRight: 8 }}
        >
          {form.categories.map((c) => {
            const on = form.categoryId === c.id;
            const accent = accentFor(c.id);
            return (
              <Pressable
                key={c.id}
                onPress={() => form.setCategoryId(c.id)}
                style={[
                  a.railPill,
                  { borderColor: on ? accent : colors.line },
                  on && { backgroundColor: accent },
                  pointer,
                ]}
              >
                <Ionicons name={iconFor(c.id)} size={16} color={on ? "#fff" : accent} />
                <Text style={[a.railText, on && { color: "#fff" }]}>{categoryLabel(c.id, c.name)}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <ErrorText text={form.fieldErrors.category} />
      </View>

      {noteOpen ? (
        <View style={{ gap: 8 }}>
          <Text style={a.sectionLabel}>{t("submit.disposalNote")}</Text>
          <Input
            value={form.disposalNote}
            onChangeText={form.setDisposalNote}
            placeholder={t("submit.disposalPlaceholder")}
            multiline
            autoFocus
          />
        </View>
      ) : (
        <Pressable onPress={() => setNoteOpen(true)} style={[a.addNote, pointer]}>
          <Ionicons name="add-circle-outline" size={20} color={colors.green} />
          <Text style={a.addNoteText}>Add a disposal note</Text>
        </Pressable>
      )}
    </View>
  );
}

function PhotoFirstFooter({ form }: { form: AddItemFormModel }) {
  return (
    <StickyPublish
      form={form}
      caption={<Text style={s.footerCaption}>Publishes immediately as {form.displayName}</Text>}
    />
  );
}

const a = StyleSheet.create({
  hero: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: colors.line,
  },
  heroEmpty: {
    backgroundColor: colors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "#a9c6a4",
  },
  cameraCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  heroTitle: { fontSize: 17, fontWeight: "700", color: colors.greenDark },
  heroActions: {
    position: "absolute",
    top: 12,
    right: 12,
    flexDirection: "row",
    gap: 8,
  },
  heroPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,253,248,0.92)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  heroPillText: { fontWeight: "700", color: colors.ink, fontSize: 13 },
  nameInput: {
    fontFamily: serif,
    fontSize: 30,
    color: colors.ink,
    paddingVertical: 6,
    borderBottomWidth: 2,
    borderBottomColor: colors.line,
  },
  sectionLabel: { fontSize: 15, fontWeight: "700", color: colors.ink },
  railPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1.5,
    backgroundColor: colors.card,
  },
  railText: { fontWeight: "700", color: colors.ink },
  addNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },
  addNoteText: { color: colors.green, fontWeight: "700", fontSize: 15 },
});

/* ------------------------------------------------------------------ B: Numbered steps */

function NumberedSteps(form: AddItemFormModel): VariantView {
  const doneCount = Number(Boolean(form.categoryId)) + Number(Boolean(form.itemName.trim()) && !form.nameTaken);
  return {
    body: <NumberedStepsBody form={form} />,
    footer: (
      <StickyPublish
        form={form}
        caption={
          <View style={b.progressRow}>
            <View style={b.progressTrack}>
              <View style={[b.progressFill, { width: `${(doneCount / 2) * 100}%` }]} />
            </View>
            <Text style={s.footerCaption}>{doneCount}/2 required</Text>
          </View>
        }
      />
    ),
  };
}

function Step({
  n,
  title,
  optional,
  done,
  last,
  children,
}: {
  n: number;
  title: string;
  optional?: boolean;
  done: boolean;
  last?: boolean;
  children: ReactNode;
}) {
  return (
    <View style={b.step}>
      <View style={b.rail}>
        <View style={[b.badge, done && b.badgeDone]}>
          {done ? <Ionicons name="checkmark" size={16} color="#fff" /> : <Text style={b.badgeText}>{n}</Text>}
        </View>
        {last ? null : <View style={[b.railLine, done && { backgroundColor: colors.green }]} />}
      </View>
      <View style={b.stepBody}>
        <View style={b.stepHeader}>
          <Text style={b.stepTitle}>{title}</Text>
          {optional ? <Text style={b.optional}>Optional</Text> : null}
        </View>
        {children}
      </View>
    </View>
  );
}

function NumberedStepsBody({ form }: { form: AddItemFormModel }) {
  const { t } = useTranslation();
  return (
    <View style={{ gap: 4 }}>
      <Text style={b.headline}>{t("submit.addItemHeadline")}</Text>
      <Text style={[s.hint, { marginBottom: 16 }]}>Publishes immediately as {form.displayName}.</Text>
      {form.formError ? <Banner tone="bad" title={t("submit.couldNotPublish")} body={form.formError} /> : null}

      <Step n={1} title="What is it made of?" done={Boolean(form.categoryId)}>
        <View style={b.grid}>
          {form.categories.map((c) => {
            const on = form.categoryId === c.id;
            const accent = accentFor(c.id);
            return (
              <Pressable
                key={c.id}
                onPress={() => form.setCategoryId(c.id)}
                style={[b.tile, on && { borderColor: accent, backgroundColor: `${accent}14` }, pointer]}
              >
                <View style={[b.tileIcon, { backgroundColor: on ? accent : `${accent}1f` }]}>
                  <Ionicons name={iconFor(c.id)} size={20} color={on ? "#fff" : accent} />
                </View>
                <Text style={[b.tileText, on && { color: accent }]}>{categoryLabel(c.id, c.name)}</Text>
              </Pressable>
            );
          })}
        </View>
        <ErrorText text={form.fieldErrors.category} />
      </Step>

      <Step n={2} title="What is it called?" done={Boolean(form.itemName.trim()) && !form.nameTaken}>
        <Input
          value={form.itemName}
          onChangeText={form.setItemName}
          placeholder={t("submit.itemPlaceholder")}
          maxLength={80}
        />
        {form.matchLabel ? <Text style={s.hint}>{form.matchLabel}</Text> : null}
        <ErrorText text={form.fieldErrors.item} />
      </Step>

      <Step n={3} title="Show it" optional done={Boolean(form.picture)}>
        <View style={b.photoRow}>
          <Pressable onPress={form.pickPicture} style={[b.thumb, pointer]}>
            {form.picture ? (
              <Image source={{ uri: form.picture.uri }} style={StyleSheet.absoluteFill} />
            ) : (
              <Ionicons name="image-outline" size={28} color={colors.muted} />
            )}
          </Pressable>
          <View style={{ flex: 1, gap: 6 }}>
            <Pressable onPress={form.pickPicture} style={pointer}>
              <Text style={b.link}>{form.picture ? t("submit.changePicture") : t("submit.addPicture")}</Text>
            </Pressable>
            {form.picture ? (
              <Pressable onPress={form.removePicture} style={pointer}>
                <Text style={[b.link, { color: colors.danger }]}>{t("submit.removePicture")}</Text>
              </Pressable>
            ) : (
              <Text style={s.hint}>JPEG, PNG or WebP · max 1.5 MB</Text>
            )}
          </View>
        </View>
      </Step>

      <Step n={4} title="How do you get rid of it?" optional done={Boolean(form.disposalNote.trim())} last>
        <Input
          value={form.disposalNote}
          onChangeText={form.setDisposalNote}
          placeholder="e.g. Rinse and drop in the yellow bin"
          multiline
        />
      </Step>
    </View>
  );
}

const b = StyleSheet.create({
  headline: { fontFamily: serif, fontSize: 28, color: colors.ink },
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
  railLine: {
    flex: 1,
    width: 2,
    backgroundColor: colors.line,
    marginVertical: 4,
  },
  stepBody: { flex: 1, gap: 10, paddingBottom: 26 },
  stepHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 30,
  },
  stepTitle: { fontSize: 17, fontWeight: "700", color: colors.ink },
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
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: {
    width: "31%",
    flexGrow: 1,
    alignItems: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  tileIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  tileText: { fontWeight: "700", color: colors.ink, fontSize: 13 },
  photoRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  thumb: {
    width: 84,
    height: 84,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  link: { color: colors.green, fontWeight: "700", fontSize: 15 },
  progressRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.line,
    overflow: "hidden",
  },
  progressFill: { height: 6, backgroundColor: colors.green },
});

/* ------------------------------------------------------------------ C: Live preview */

function LivePreview(form: AddItemFormModel): VariantView {
  return {
    body: <LivePreviewBody form={form} />,
    footer: <StickyPublish form={form} />,
  };
}

function LivePreviewBody({ form }: { form: AddItemFormModel }) {
  const { t } = useTranslation();
  const cat = form.categories.find((c) => c.id === form.categoryId);
  const accent = cat ? accentFor(cat.id) : colors.muted;
  return (
    <View style={{ gap: 18 }}>
      {form.formError ? <Banner tone="bad" title={t("submit.couldNotPublish")} body={form.formError} /> : null}

      {/* Preview */}
      <View style={c.stage}>
        <Text style={c.stageLabel}>PREVIEW</Text>
        <View style={c.card}>
          <View style={[c.cardMedia, { backgroundColor: `${accent}22` }]}>
            {form.picture ? (
              <Image source={{ uri: form.picture.uri }} style={StyleSheet.absoluteFill} />
            ) : (
              <Ionicons name={cat ? iconFor(cat.id) : "cube-outline"} size={40} color={accent} />
            )}
          </View>
          <View style={c.cardBody}>
            {cat ? (
              <View style={[c.catTag, { backgroundColor: accent }]}>
                <Text style={c.catTagText}>{categoryLabel(cat.id, cat.name)}</Text>
              </View>
            ) : (
              <Text style={[s.hint, { fontStyle: "italic" }]}>No category yet</Text>
            )}
            <Text style={[c.cardTitle, !form.itemName.trim() && { color: colors.muted }]} numberOfLines={2}>
              {form.itemName.trim() || "Untitled item"}
            </Text>
            {form.disposalNote.trim() ? (
              <Text style={s.hint} numberOfLines={2}>
                {form.disposalNote.trim()}
              </Text>
            ) : null}
            <Text style={c.byline}>by {form.displayName}</Text>
          </View>
        </View>
      </View>

      {/* Grouped fields */}
      <View style={c.group}>
        <View style={c.row}>
          <Text style={c.rowLabel}>Name</Text>
          <TextInput
            value={form.itemName}
            onChangeText={form.setItemName}
            placeholder="Required"
            placeholderTextColor={colors.muted}
            maxLength={80}
            style={c.rowInput}
          />
        </View>
        {form.matchLabel || form.fieldErrors.item ? (
          <View style={c.rowNote}>
            {form.matchLabel ? <Text style={s.hint}>{form.matchLabel}</Text> : null}
            <ErrorText text={form.fieldErrors.item} />
          </View>
        ) : null}
        <View style={c.sep} />

        <View style={[c.row, { alignItems: "flex-start", flexDirection: "column", gap: 12 }]}>
          <Text style={c.rowLabel}>Material</Text>
          <View style={c.circles}>
            {form.categories.map((cc) => {
              const on = form.categoryId === cc.id;
              const ac = accentFor(cc.id);
              return (
                <Pressable key={cc.id} onPress={() => form.setCategoryId(cc.id)} style={[c.circleWrap, pointer]}>
                  <View
                    style={[
                      c.circle,
                      {
                        borderColor: on ? ac : colors.line,
                        backgroundColor: on ? ac : colors.bg,
                      },
                    ]}
                  >
                    <Ionicons name={iconFor(cc.id)} size={20} color={on ? "#fff" : ac} />
                  </View>
                  <Text style={[c.circleText, on && { color: ac, fontWeight: "800" }]} numberOfLines={1}>
                    {categoryLabel(cc.id, cc.name)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <ErrorText text={form.fieldErrors.category} />
        </View>
        <View style={c.sep} />

        <Pressable onPress={form.pickPicture} style={[c.row, pointer]}>
          <Text style={c.rowLabel}>Photo</Text>
          <View style={c.rowRight}>
            <Text style={c.rowValue}>{form.picture ? "Change" : "Add"}</Text>
            {form.picture ? (
              <Pressable
                onPress={form.removePicture}
                hitSlop={8}
                style={pointer}
                accessibilityLabel={t("submit.removePicture")}
              >
                <Ionicons name="close-circle" size={20} color={colors.muted} />
              </Pressable>
            ) : (
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            )}
          </View>
        </Pressable>
        <View style={c.sep} />

        <View style={[c.row, { flexDirection: "column", alignItems: "stretch", gap: 6 }]}>
          <Text style={c.rowLabel}>Disposal note</Text>
          <TextInput
            value={form.disposalNote}
            onChangeText={form.setDisposalNote}
            placeholder={t("submit.disposalPlaceholder")}
            placeholderTextColor={colors.muted}
            multiline
            style={c.noteInput}
          />
        </View>
      </View>
    </View>
  );
}

const c = StyleSheet.create({
  stage: {
    backgroundColor: colors.stage,
    borderRadius: 22,
    padding: 16,
    gap: 10,
  },
  stageLabel: {
    color: "#f1f6ee",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: "hidden",
    flexDirection: "row",
  },
  cardMedia: {
    width: 110,
    minHeight: 120,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  cardBody: { flex: 1, padding: 14, gap: 6 },
  catTag: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  catTagText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 11,
    letterSpacing: 0.4,
  },
  cardTitle: { fontFamily: serif, fontSize: 22, color: colors.ink },
  byline: { color: colors.muted, fontSize: 12, marginTop: "auto" },
  group: {
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.ink,
    minWidth: 70,
  },
  rowInput: {
    flex: 1,
    fontSize: 16,
    color: colors.ink,
    textAlign: "right",
    paddingVertical: 0,
  },
  rowNote: { paddingHorizontal: 16, paddingBottom: 10, marginTop: -6 },
  rowRight: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 6,
  },
  rowValue: { color: colors.green, fontWeight: "700", fontSize: 15 },
  sep: { height: 1, backgroundColor: colors.line, marginLeft: 16 },
  circles: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignSelf: "stretch",
  },
  circleWrap: { alignItems: "center", gap: 4, width: 52 },
  circle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  circleText: { fontSize: 11, color: colors.muted, fontWeight: "600" },
  noteInput: {
    fontSize: 15,
    color: colors.ink,
    minHeight: 64,
    textAlignVertical: "top",
    paddingVertical: 0,
  },
});

/* ------------------------------------------------------------------ shared bits */

const s = StyleSheet.create({
  hint: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  error: { color: colors.danger, fontSize: 13 },
  pressed: { opacity: 0.82 },
  footer: {
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.bg,
  },
  footerCaption: { color: colors.muted, fontSize: 12, textAlign: "center" },
});
