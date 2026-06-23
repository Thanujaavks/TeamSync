import React, { useState, forwardRef } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  TextInputProps,
  Pressable,
  ViewStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, radius } from '../../constants/theme';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  onRightIconPress?: () => void;
  containerStyle?: ViewStyle;
}

const AnimatedView = Animated.createAnimatedComponent(View);

export const Input = forwardRef<TextInput, InputProps>(function Input(
  {
    label,
    error,
    hint,
    leftIcon,
    rightIcon,
    onRightIconPress,
    containerStyle,
    secureTextEntry,
    ...props
  },
  ref
) {
  const [isFocused, setIsFocused] = useState(false);
  const [isSecureVisible, setIsSecureVisible] = useState(false);

  const focus = useSharedValue(0);

  const animatedBorderStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      focus.value,
      [0, 1],
      [error ? colors.danger : colors.neutral200, error ? colors.danger : colors.primary]
    ),
    borderWidth: withTiming(isFocused ? 2 : 1.5, { duration: 150 }),
  }));

  const handleFocus = () => {
    setIsFocused(true);
    focus.value = withTiming(1, { duration: 200 });
    props.onFocus?.({} as any);
  };

  const handleBlur = () => {
    setIsFocused(false);
    focus.value = withTiming(0, { duration: 200 });
    props.onBlur?.({} as any);
  };

  const resolvedRightIcon = secureTextEntry
    ? isSecureVisible
      ? 'eye-off-outline'
      : 'eye-outline'
    : rightIcon;

  return (
    <View style={[styles.container, containerStyle]}>
      {label && (
        <Text style={[styles.label, error && styles.labelError]}>{label}</Text>
      )}

      <AnimatedView style={[styles.inputWrapper, animatedBorderStyle]}>
        {leftIcon && (
          <Ionicons
            name={leftIcon}
            size={18}
            color={isFocused ? colors.primary : colors.neutral400}
            style={styles.leftIcon}
          />
        )}

        <TextInput
          ref={ref}
          style={[styles.input, leftIcon && styles.inputWithLeft]}
          placeholderTextColor={colors.neutral400}
          secureTextEntry={secureTextEntry && !isSecureVisible}
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...props}
        />

        {resolvedRightIcon && (
          <Pressable
            onPress={
              secureTextEntry
                ? () => setIsSecureVisible((v) => !v)
                : onRightIconPress
            }
            style={styles.rightIconBtn}
            hitSlop={8}
          >
            <Ionicons
              name={resolvedRightIcon}
              size={18}
              color={colors.neutral400}
            />
          </Pressable>
        )}
      </AnimatedView>

      {error ? (
        <View style={styles.errorRow}>
          <Ionicons name="alert-circle-outline" size={13} color={colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  label: {
    ...typography.captionMedium,
    color: colors.neutral700,
    marginBottom: 2,
  },
  labelError: { color: colors.danger },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.neutral200,
    minHeight: 48,
    paddingHorizontal: spacing.md,
  },
  leftIcon: { marginRight: spacing.sm },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.neutral900,
    paddingVertical: spacing.md - 2,
  },
  inputWithLeft: { paddingLeft: 0 },
  rightIconBtn: { padding: spacing.xs, marginLeft: spacing.xs },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
  },
  hint: {
    ...typography.caption,
    color: colors.neutral500,
  },
});
