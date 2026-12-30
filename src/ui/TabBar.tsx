import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, size } from '@/theme';

import { T } from './T';

type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/** 아이콘 없이 글자만 있는 탭 */
export function TabBar({ state, descriptors, emitter, navigateToTab, insets }: Props) {
  return (
    <View accessibilityRole="tablist" style={[styles.bar, { paddingBottom: insets.bottom + 6 }]}>
      {state.routes.map((route, index) => {
        const selected = state.index === index;
        const title = descriptors[route.key]?.options.title ?? route.name;

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!selected && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={title}
            onPress={onPress}
            style={styles.tab}>
            <T variant={selected ? 'action' : 'body'} color={selected ? 'ink' : 'soft'}>
              {title}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.bg,
  },
  tab: { flex: 1, minHeight: size.touch, alignItems: 'center', justifyContent: 'center' },
});
