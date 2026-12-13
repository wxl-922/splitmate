import Ionicons from '@expo/vector-icons/Ionicons';
import type { StackScreenProps } from '@react-navigation/stack';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { PrimaryButton } from '../components/PrimaryButton';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { type AiSettings, isValidBaseUrl, normalizeAiSettings } from '../lib/aiSettings';
import { showDialog } from '../lib/dialog';
import type { RootStackParamList } from '../navigation/types';
import {
  clearStoredAiSettings,
  loadStoredAiSettings,
  saveStoredAiSettings,
} from '../services/aiSettingsStore';
import { AiRequestError, forgetVerifiedAiConfig, testAiConnection } from '../services/qwen';
import { useSplitmate } from '../state/SplitmateProvider';
import { createThemedStyles, useColors } from '../state/ThemeProvider';
import { describeAiError } from '../utils/aiErrors';

type AiSettingsScreenProps = StackScreenProps<RootStackParamList, 'AiSettings'>;

type TestState =
  | { kind: 'idle' }
  | { kind: 'testing' }
  | { kind: 'ok' }
  | { kind: 'error'; message: string };

export function AiSettingsScreen({ navigation }: AiSettingsScreenProps) {
  const { copy } = useSplitmate();
  const colors = useColors();
  const styles = useStyles();
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [model, setModel] = useState('');
  const [hasStoredKey, setHasStoredKey] = useState(false);
  const [isKeyVisible, setIsKeyVisible] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [testState, setTestState] = useState<TestState>({ kind: 'idle' });
  const [formError, setFormError] = useState<string | null>(null);
  const testAbort = useRef<AbortController | null>(null);

  useEffect(() => {
    let isActive = true;

    loadStoredAiSettings().then((stored) => {
      if (!isActive || !stored?.apiKey) {
        return;
      }

      const saved = normalizeAiSettings(stored);
      setApiKey(saved.apiKey);
      setBaseUrl(saved.baseUrl);
      setModel(saved.model);
      setHasStoredKey(true);
    });

    return () => {
      isActive = false;
      testAbort.current?.abort();
    };
  }, []);

  // A test result only describes the settings it was run with.
  function resetFeedback() {
    setTestState({ kind: 'idle' });
    setFormError(null);
  }

  /** The settings as typed, or null after explaining what is missing. */
  function readForm(): AiSettings | null {
    if (!apiKey.trim()) {
      setFormError(copy.aiSettingsKeyRequired);
      return null;
    }

    if (!isValidBaseUrl(baseUrl)) {
      setFormError(copy.aiSettingsInvalidUrl);
      return null;
    }

    if (!model.trim()) {
      setFormError(copy.aiSettingsModelRequired);
      return null;
    }

    setFormError(null);
    return normalizeAiSettings({ apiKey, baseUrl, model });
  }

  async function handleTest() {
    const settings = readForm();

    if (!settings) {
      return;
    }

    testAbort.current?.abort();
    const controller = new AbortController();
    testAbort.current = controller;
    setTestState({ kind: 'testing' });

    try {
      await testAiConnection(settings, controller.signal);
      setTestState({ kind: 'ok' });
    } catch (error) {
      if (controller.signal.aborted) {
        return;
      }

      // Here the user is already in settings, so the message does not send them there.
      const isRejected =
        error instanceof AiRequestError && (error.status === 401 || error.status === 403);
      setTestState({
        kind: 'error',
        message: isRejected
          ? copy.aiSettingsKeyInvalid
          : describeAiError(error, copy, copy.aiSettingsTest),
      });
    }
  }

  async function handleSave() {
    const settings = readForm();

    if (!settings) {
      return;
    }

    setIsSaving(true);

    try {
      await saveStoredAiSettings(settings);
      navigation.goBack();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : String(error));
      setIsSaving(false);
    }
  }

  function handleClear() {
    showDialog(copy.aiSettingsClear, copy.aiSettingsClearConfirm, [
      { text: copy.cancel, style: 'cancel' },
      {
        text: copy.aiSettingsClear,
        style: 'destructive',
        onPress: async () => {
          await clearStoredAiSettings();
          forgetVerifiedAiConfig();
          setApiKey('');
          setBaseUrl('');
          setModel('');
          setHasStoredKey(false);
          resetFeedback();
        },
      },
    ]);
  }

  const isTesting = testState.kind === 'testing';

  return (
    <ScreenScaffold
      footer={
        <PrimaryButton disabled={isSaving} label={copy.aiSettingsSave} onPress={handleSave} />
      }
    >
      <View style={styles.section}>
        <Text style={styles.label}>{copy.aiSettingsApiKey}</Text>
        <View style={styles.field}>
          <TextInput
            accessibilityLabel={copy.aiSettingsApiKey}
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect={false}
            importantForAutofill="no"
            onChangeText={(value) => {
              setApiKey(value);
              resetFeedback();
            }}
            placeholder={copy.aiSettingsApiKeyPlaceholder}
            placeholderTextColor={colors.textMuted}
            secureTextEntry={!isKeyVisible}
            spellCheck={false}
            style={styles.input}
            textContentType="none"
            value={apiKey}
          />
          <Pressable
            accessibilityLabel={copy.aiSettingsApiKey}
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setIsKeyVisible((visible) => !visible)}
          >
            <Ionicons
              color={colors.textMuted}
              name={isKeyVisible ? 'eye-off-outline' : 'eye-outline'}
              size={22}
            />
          </Pressable>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>{copy.aiSettingsBaseUrl}</Text>
        <View style={styles.field}>
          <TextInput
            accessibilityLabel={copy.aiSettingsBaseUrl}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            onChangeText={(value) => {
              setBaseUrl(value);
              resetFeedback();
            }}
            placeholder={copy.aiSettingsBaseUrlPlaceholder}
            placeholderTextColor={colors.textMuted}
            spellCheck={false}
            style={styles.input}
            value={baseUrl}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>{copy.aiSettingsModel}</Text>
        <View style={styles.field}>
          <TextInput
            accessibilityLabel={copy.aiSettingsModel}
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={(value) => {
              setModel(value);
              resetFeedback();
            }}
            placeholder={copy.aiSettingsModelPlaceholder}
            placeholderTextColor={colors.textMuted}
            spellCheck={false}
            style={styles.input}
            value={model}
          />
        </View>
      </View>

      <Text style={styles.hint}>{copy.aiSettingsHint}</Text>

      {formError ? <Text style={styles.error}>{formError}</Text> : null}
      {testState.kind === 'ok' ? (
        <View style={styles.status}>
          <Ionicons color={colors.receivable} name="checkmark-circle" size={20} />
          <Text style={styles.ok}>{copy.aiSettingsTestOk}</Text>
        </View>
      ) : null}
      {testState.kind === 'error' ? <Text style={styles.error}>{testState.message}</Text> : null}

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          disabled={isTesting}
          onPress={handleTest}
          style={({ pressed }) => [styles.secondary, pressed || isTesting ? styles.dimmed : null]}
        >
          <Text style={styles.secondaryLabel}>
            {isTesting ? copy.aiSettingsTesting : copy.aiSettingsTest}
          </Text>
        </Pressable>
        {hasStoredKey ? (
          <Pressable accessibilityRole="button" onPress={handleClear} style={styles.clear}>
            <Text style={styles.clearLabel}>{copy.aiSettingsClear}</Text>
          </Pressable>
        ) : null}
      </View>
    </ScreenScaffold>
  );
}

const useStyles = createThemedStyles((colors) => ({
  section: {
    gap: 8,
  },
  label: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  field: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 18,
    flexDirection: 'row',
    gap: 10,
    minHeight: 54,
    paddingHorizontal: 16,
  },
  input: {
    color: colors.text,
    flex: 1,
    fontSize: 16,
    paddingVertical: 14,
  },
  hint: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  status: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  ok: {
    color: colors.receivable,
    fontSize: 14,
    fontWeight: '700',
  },
  error: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '700',
  },
  actions: {
    gap: 4,
  },
  secondary: {
    alignItems: 'center',
    borderColor: colors.line,
    borderRadius: 18,
    borderWidth: 1.5,
    justifyContent: 'center',
    minHeight: 50,
  },
  secondaryLabel: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  dimmed: {
    opacity: 0.6,
  },
  clear: {
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  clearLabel: {
    color: colors.danger,
    fontSize: 15,
    fontWeight: '700',
  },
}));
