import { SymbolView } from 'expo-symbols';
import { Platform, View } from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';

export type IconProps = {
  name: SFSymbol;
  size?: number;
  color: string;
  /** Optional accessible label; omit for purely decorative glyphs. */
  label?: string;
};

/**
 * Renders an SF Symbol.
 *
 * Deliberately NOT named `Symbol`: that shadows the global `Symbol` in every
 * module that imports it, and the transpiled `Symbol.for('react.element')`
 * calls React emits then resolve to this component instead of the built-in.
 */
export function Icon({ name, size = 20, color, label }: IconProps) {
  // SF Symbols are iOS-only. Elsewhere, hold the space so layouts stay intact
  // instead of rendering a missing-glyph box.
  if (Platform.OS !== 'ios') {
    return <View style={{ width: size, height: size }} accessibilityLabel={label} />;
  }

  return (
    <SymbolView
      name={name}
      size={size}
      tintColor={color}
      type="hierarchical"
      accessibilityLabel={label}
      accessibilityElementsHidden={label === undefined}
      importantForAccessibility={label === undefined ? 'no-hide-descendants' : 'yes'}
    />
  );
}
