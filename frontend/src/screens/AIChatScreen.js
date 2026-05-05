import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, FlatList, StyleSheet, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../theme/colors';
import api from '../utils/api';

const SUGGESTIONS = [
  "How much water should I drink?",
  "Best foods for muscle recovery?",
  "How to improve sleep quality?",
  "Tips for reducing stress?",
  "How many calories should I eat?",
];

let msgId = 1;
const mkMsg = (text, isUser) => ({ id: String(msgId++), text, isUser, time: new Date() });

export default function AIChatScreen() {
  const [messages, setMessages] = useState([
    mkMsg("Hello! I'm your GoHealthy AI coach. I can help with nutrition, hydration, workouts, sleep, and mental wellness. What would you like to know?", false),
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages]);

  const sendMessage = async (text) => {
    const msg = text || input.trim();
    if (!msg) return;
    setInput('');
    setMessages((m) => [...m, mkMsg(msg, true)]);
    setLoading(true);
    try {
      const res = await api.post('/chat', { message: msg });
      setMessages((m) => [...m, mkMsg(res.data.response, false)]);
    } catch {
      setMessages((m) => [...m, mkMsg("I'm having trouble connecting. Please check your network and try again.", false)]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    Alert.alert(
      'Clear Chat',
      'Are you sure you want to clear the chat history?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            msgId = 1;
            setMessages([mkMsg("Hello! I'm your GoHealthy AI coach. I can help with nutrition, hydration, workouts, sleep, and mental wellness. What would you like to know?", false)]);
          },
        },
      ]
    );
  };

  const fmtTime = (d) => d.toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' });

  const renderMessage = ({ item }) => (
    <View style={[styles.msgRow, item.isUser ? styles.msgRowUser : styles.msgRowAI]}>
      {!item.isUser && (
        <View style={styles.aiAvatar}>
          <Ionicons name="leaf" size={16} color="#fff" />
        </View>
      )}
      <View style={[styles.bubble, item.isUser ? styles.bubbleUser : styles.bubbleAI]}>
        <Text style={[styles.bubbleText, item.isUser && styles.bubbleTextUser]}>{item.text}</Text>
        <Text style={[styles.timeText, item.isUser && styles.timeTextUser]}>{fmtTime(item.time)}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <LinearGradient colors={[colors.primaryDark, colors.primary]} style={styles.header}>
        <View style={styles.headerRow}>
          <View style={styles.aiInfo}>
            <View style={styles.aiAvatarLg}>
              <Ionicons name="leaf" size={22} color="#fff" />
            </View>
            <View>
              <Text style={styles.headerTitle}>GoHealthy AI</Text>
              <View style={styles.statusRow}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText}>Online · Health Coach</Text>
              </View>
            </View>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={clearChat} style={styles.headerBtn}>
              <Ionicons name="trash-outline" size={22} color="rgba(255,255,255,0.8)" />
            </TouchableOpacity>
            <Ionicons name="information-circle-outline" size={24} color="rgba(255,255,255,0.8)" />
          </View>
        </View>
      </LinearGradient>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={0}>
        <FlatList
          ref={listRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.chatList}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={loading ? (
            <View style={styles.typingIndicator}>
              <View style={styles.aiAvatar}>
                <Ionicons name="leaf" size={16} color="#fff" />
              </View>
              <View style={styles.typingBubble}>
                <ActivityIndicator size="small" color={colors.textSecondary} />
                <Text style={styles.typingText}>Thinking...</Text>
              </View>
            </View>
          ) : null}
        />

        {messages.length <= 2 && (
          <View style={styles.suggestions}>
            <Text style={styles.suggestLabel}>Try asking:</Text>
            <ScrollableSuggestions onPress={sendMessage} />
          </View>
        )}

        <View style={styles.inputRow}>
          <TouchableOpacity style={styles.iconBtn}>
            <Ionicons name="image-outline" size={22} color={colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn}>
            <Ionicons name="mic-outline" size={22} color={colors.textSecondary} />
          </TouchableOpacity>
          <TextInput
            style={styles.textInput}
            placeholder="Ask a health question..."
            placeholderTextColor={colors.textLight}
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={500}
            onSubmitEditing={() => sendMessage()}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
            onPress={() => sendMessage()}
            disabled={!input.trim() || loading}
          >
            <Ionicons name="send" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ScrollableSuggestions({ onPress }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {SUGGESTIONS.map((s) => (
        <TouchableOpacity key={s} style={styles.suggestChip} onPress={() => onPress(s)}>
          <Text style={styles.suggestText}>{s}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: 16, paddingVertical: 14 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  aiInfo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  aiAvatarLg: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#fff' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#2ECC71' },
  statusText: { fontSize: 12, color: 'rgba(255,255,255,0.8)' },
  chatList: { padding: 16, paddingBottom: 8 },
  msgRow: { flexDirection: 'row', marginBottom: 14, alignItems: 'flex-end', gap: 8 },
  msgRowUser: { justifyContent: 'flex-end' },
  msgRowAI: { justifyContent: 'flex-start' },
  aiAvatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  bubble: { maxWidth: '78%', borderRadius: 18, padding: 12 },
  bubbleUser: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  bubbleAI: { backgroundColor: '#fff', borderBottomLeftRadius: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  bubbleText: { fontSize: 14, color: colors.textPrimary, lineHeight: 21 },
  bubbleTextUser: { color: '#fff' },
  timeText: { fontSize: 11, color: colors.textSecondary, marginTop: 4, alignSelf: 'flex-end' },
  timeTextUser: { color: 'rgba(255,255,255,0.7)' },
  typingIndicator: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  typingBubble: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 18, borderBottomLeftRadius: 4, padding: 12 },
  typingText: { fontSize: 13, color: colors.textSecondary },
  suggestions: { paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: '#fff' },
  suggestLabel: { fontSize: 12, color: colors.textSecondary, marginBottom: 8 },
  suggestChip: { backgroundColor: colors.background, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1, borderColor: colors.border },
  suggestText: { fontSize: 12, color: colors.textPrimary },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: colors.border, gap: 6 },
  iconBtn: { padding: 6, marginBottom: 4 },
  textInput: { flex: 1, backgroundColor: colors.background, borderRadius: 22, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: colors.textPrimary, maxHeight: 100, borderWidth: 1, borderColor: colors.border },
  sendBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', marginBottom: 2 },
  sendBtnDisabled: { backgroundColor: colors.textLight },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerBtn: { padding: 2 },
});
