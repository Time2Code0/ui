# Meter

## When to use

- Bounded scalar measurement display (not task progress).
- Quality/capacity indicators with min/max semantics.

## When NOT to use

- If displaying task completion or async progress -> use Progress instead.
- If the indicator is indeterminate -> use `Spinner` (from `loading`) or Progress instead.

## Install

```bash
npx time2code add meter
```

## Canonical imports

```tsx
import {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
  MeterValue,
} from "@/components/ui/meter"
```

## Minimal pattern

```tsx
<Meter value={40}>
  <MeterLabel>Storage usage</MeterLabel>
  <MeterValue />
  <MeterTrack>
    <MeterIndicator />
  </MeterTrack>
</Meter>
```

When supplying children (including only a label or value), include `MeterTrack` and `MeterIndicator` to retain the bar. The root renders its default track and indicator only when no children are supplied.

## Patterns from particles

### Key patterns

Meter with formatted value and range:

```tsx
<Meter value={75} min={0} max={100}>
  <div className="flex justify-between text-sm">
    <MeterLabel>Storage</MeterLabel>
    <MeterValue>{({ formattedValue }) => `${formattedValue} used`}</MeterValue>
  </div>
  <MeterTrack>
    <MeterIndicator />
  </MeterTrack>
</Meter>
```

Status colors: set `variant="success" | "warning" | "destructive"` on `MeterIndicator`.

Minimal meter without a visible label:

```tsx
<Meter value={40} aria-label="Storage usage" />
```

### More examples

See `p-meter-1` through `p-meter-4` for label, formatted value, and range patterns.

## Common pitfalls

- Using meter to represent completion tasks better suited for `Progress`.
- Missing min/max context when values are not obvious to the user.
- Treating meter as interactive control rather than read-only indicator.

## Useful particle references

- basic meter: `p-meter-1`
- without label and value: `p-meter-2`
- with formatted value: `p-meter-3`
- with range: `p-meter-4`
