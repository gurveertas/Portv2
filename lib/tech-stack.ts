export const techCategories = ["Frontend", "Backend", "Cloud", "Databases", "DevOps", "Tools", "Other"];

export const techColors = [
  { value: "graphite", label: "Graphite" },
  { value: "rose", label: "Rose" },
  { value: "violet", label: "Violet" },
  { value: "blue", label: "Blue" },
  { value: "mint", label: "Mint" },
  { value: "amber", label: "Amber" },
] as const;

export function techColor(value: string | null | undefined) {
  return techColors.find((color) => color.value === value)?.value ?? "graphite";
}

export function techCategory(value: string | null | undefined) {
  const label = value?.trim().replace(/\s+/g, " ") || "Other";
  return techCategories.find((category) => category.toLowerCase() === label.toLowerCase()) ?? label;
}

export function groupTechnologies<T extends { category: string | null }>(entries: T[]) {
  const groups = new Map<string, { category: string; entries: T[] }>();
  for (const entry of entries) {
    const category = techCategory(entry.category);
    const key = category.toLowerCase();
    const group = groups.get(key);
    if (group) group.entries.push(entry);
    else groups.set(key, { category, entries: [entry] });
  }

  function rank(category: string) {
    if (category === "Other") return techCategories.length;
    const index = techCategories.indexOf(category);
    return index === -1 ? techCategories.length - 1 : index;
  }

  return Array.from(groups.values()).sort((left, right) =>
    rank(left.category) - rank(right.category) || left.category.localeCompare(right.category)
  );
}
