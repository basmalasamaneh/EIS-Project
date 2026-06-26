import { Bot, MessageCircle, Send } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  ListRenderItem,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppSettings } from '../hooks/useAppSettings';
import { ChatbotApiError, sendChatMessageToN8n } from '../services/chatbotApi';
import { getEmergencyProfile } from '../storage/storage';
import { radius, shadows, spacing, typography } from '../theme';
import { EmergencyProfile } from '../types';

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
};

export function ChatbotScreen() {
  const { colors, isRTL, language, t } = useAppSettings();
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const [profile, setProfile] = useState<EmergencyProfile | null>(null);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: t('chatbot.welcome'),
    },
  ]);
  const [loading, setLoading] = useState(false);

  const textAlign = isRTL ? 'right' : 'left';
  const writingDirection = isRTL ? 'rtl' : 'ltr';
  const rowDirection = isRTL ? 'row-reverse' : 'row';
  const canSend = Boolean(input.trim()) && !loading;

  useEffect(() => {
    getEmergencyProfile()
      .then(setProfile)
      .catch(() => setProfile(null));
  }, []);

  const scrollToLatest = useCallback(() => {
    requestAnimationFrame(() => {
      listRef.current?.scrollToEnd({ animated: true });
    });
  }, []);

  const appendMessage = useCallback((message: ChatMessage) => {
    setMessages((currentMessages) => [...currentMessages, message]);
  }, []);

  const handleSend = async () => {
    const trimmedMessage = input.trim();
    if (!trimmedMessage || loading) {
      return;
    }

    appendMessage({
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmedMessage,
    });
    setInput('');
    setLoading(true);

    try {
      const response = await sendChatMessageToN8n({
        message: trimmedMessage,
        userId: getUserId(profile),
        phoneNumber: getPhoneNumber(profile),
        language,
      });

      appendMessage({
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: response.reply,
      });
    } catch (error) {
      appendMessage({
        id: `assistant-error-${Date.now()}`,
        role: 'assistant',
        text: getErrorMessage(error),
      });
    } finally {
      setLoading(false);
      scrollToLatest();
    }
  };

  const renderMessage: ListRenderItem<ChatMessage> = ({ item }) => {
    const isUser = item.role === 'user';
    const alignSelf = isUser ? (isRTL ? 'flex-end' : 'flex-start') : isRTL ? 'flex-start' : 'flex-end';
    const bubbleColor = isUser ? colors.secondary : colors.card;
    const borderColor = isUser ? colors.secondary : colors.border;
    const textColor = isUser ? colors.surface : colors.text;

    return (
      <View
        style={[
          styles.messageBubble,
          {
            alignSelf,
            backgroundColor: bubbleColor,
            borderColor,
            shadowColor: colors.shadow,
          },
        ]}
      >
        {!isUser ? (
          <View style={[styles.assistantAvatar, { backgroundColor: colors.blueSoft }]}>
            <MessageCircle size={15} color={colors.secondary} strokeWidth={2.5} />
          </View>
        ) : null}
        <Text style={[styles.messageText, { color: textColor, textAlign, writingDirection }]}>
          {item.text}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 22}
        style={[styles.screen, { backgroundColor: colors.background }]}
      >
        <View style={[styles.header, { flexDirection: rowDirection }]}>
          <View style={[styles.headerText, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
            <Text style={[styles.title, { color: colors.text, textAlign, writingDirection }]}>
              {t('chatbot.title')}
            </Text>
            <Text style={[styles.subtitle, { color: colors.muted, textAlign, writingDirection }]}>
              {t('chatbot.subtitle')}
            </Text>
          </View>

          <View style={[styles.headerIcon, { backgroundColor: colors.blueSoft }]}>
            <Bot size={22} color={colors.secondary} strokeWidth={2.6} />
          </View>
        </View>

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.messagesContent}
          onContentSizeChange={scrollToLatest}
          onLayout={scrollToLatest}
          ListFooterComponent={loading ? <TypingIndicator /> : null}
        />

        <View style={[styles.composer, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={t('chatbot.inputPlaceholder')}
            placeholderTextColor={colors.muted}
            multiline
            editable={!loading}
            returnKeyType="send"
            onSubmitEditing={handleSend}
            blurOnSubmit={false}
            style={[
              styles.input,
              {
                color: colors.text,
                backgroundColor: colors.input,
                borderColor: colors.border,
                textAlign,
                writingDirection,
              },
            ]}
          />
          <Pressable
            disabled={!canSend}
            onPress={handleSend}
            accessibilityLabel={t('chatbot.send')}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSend }}
            style={[
              styles.sendButton,
              { backgroundColor: colors.secondary },
              !canSend ? styles.disabled : null,
            ]}
          >
            {loading ? (
              <ActivityIndicator color={colors.surface} />
            ) : (
              <>
                <Send size={18} color={colors.surface} strokeWidth={2.8} />
                <Text style={[styles.sendText, { color: colors.surface }]}>{t('chatbot.send')}</Text>
              </>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );

  function TypingIndicator() {
    return (
      <View
        style={[
          styles.typingBubble,
          {
            alignSelf: isRTL ? 'flex-start' : 'flex-end',
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        <ActivityIndicator size="small" color={colors.secondary} />
        <Text style={[styles.typingText, { color: colors.muted, textAlign, writingDirection }]}>
          {t('chatbot.typing')}
        </Text>
      </View>
    );
  }

  function getErrorMessage(error: unknown) {
    if (error instanceof ChatbotApiError && error.code === 'missing-url') {
      return t('chatbot.missingUrl');
    }

    return t('chatbot.errorMessage');
  }
}

function getUserId(profile: EmergencyProfile | null) {
  if (profile?.user.id) {
    return profile.user.id;
  }

  return null;
}

function getPhoneNumber(profile: EmergencyProfile | null) {
  if (profile?.user.phoneNumber?.trim()) {
    return profile.user.phoneNumber.trim();
  }

  return null;
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  screen: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  headerText: {
    flex: 1,
    gap: spacing.xxs,
  },
  title: {
    ...typography.h2,
  },
  subtitle: {
    ...typography.caption,
    fontSize: 13,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messagesContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  messageBubble: {
    maxWidth: '86%',
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
    ...shadows.sm,
  },
  assistantAvatar: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageText: {
    ...typography.body,
    fontSize: 14,
  },
  typingBubble: {
    minHeight: 46,
    maxWidth: '86%',
    borderRadius: radius.xl,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  typingText: {
    ...typography.caption,
    fontSize: 13,
  },
  composer: {
    borderTopWidth: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: 104,
    gap: spacing.md,
  },
  input: {
    minHeight: 52,
    maxHeight: 112,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    ...typography.body,
  },
  sendButton: {
    minHeight: 50,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  sendText: {
    ...typography.label,
    fontSize: 15,
  },
  disabled: {
    opacity: 0.5,
  },
});
