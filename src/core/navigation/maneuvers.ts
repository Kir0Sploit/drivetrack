/**
 * Pure mapping from Google Directions `maneuver` codes to a display icon and a
 * spoken/written phrase. Covers the full maneuver set (turns, U-turns, ramps,
 * forks, merges, roundabouts, keep-left/right, ferry). Testable, no I/O.
 */

export type Maneuver = string | null;

const ICONS: Record<string, string> = {
  'turn-left': '↰',
  'turn-right': '↱',
  'turn-slight-left': '↖',
  'turn-slight-right': '↗',
  'turn-sharp-left': '⤴',
  'turn-sharp-right': '⤵',
  'uturn-left': '↩',
  'uturn-right': '↪',
  straight: '↑',
  merge: '⛙',
  'ramp-left': '↰',
  'ramp-right': '↱',
  'fork-left': '↖',
  'fork-right': '↗',
  'keep-left': '↖',
  'keep-right': '↗',
  'roundabout-left': '↺',
  'roundabout-right': '↻',
  ferry: '⛴',
  'ferry-train': '⛴',
};

const PHRASES: Record<string, string> = {
  'turn-left': 'Turn left',
  'turn-right': 'Turn right',
  'turn-slight-left': 'Slight left',
  'turn-slight-right': 'Slight right',
  'turn-sharp-left': 'Sharp left',
  'turn-sharp-right': 'Sharp right',
  'uturn-left': 'Make a U-turn',
  'uturn-right': 'Make a U-turn',
  straight: 'Continue straight',
  merge: 'Merge',
  'ramp-left': 'Take the ramp on the left',
  'ramp-right': 'Take the ramp on the right',
  'fork-left': 'Keep left at the fork',
  'fork-right': 'Keep right at the fork',
  'keep-left': 'Keep left',
  'keep-right': 'Keep right',
  'roundabout-left': 'Enter the roundabout',
  'roundabout-right': 'Enter the roundabout',
  ferry: 'Take the ferry',
  'ferry-train': 'Take the ferry',
};

export function maneuverIcon(maneuver: Maneuver): string {
  if (maneuver && maneuver in ICONS) return ICONS[maneuver] ?? '→';
  return '→';
}

export function maneuverPhrase(maneuver: Maneuver): string {
  if (maneuver && maneuver in PHRASES) return PHRASES[maneuver] ?? 'Continue';
  return 'Continue';
}
