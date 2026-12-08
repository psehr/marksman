export function getBountyTagColor(name: string): string {
  let hash = 2166136261;
  for (const character of name.trim().toLowerCase()) {
    hash = Math.imul(hash ^ character.codePointAt(0)!, 16777619);
  }

  // Keep brightness and saturation consistent against the dark surface.
  return `hsl(${(hash >>> 0) % 360} 65% 75%)`;
}
