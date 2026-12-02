import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Image, KeyboardAvoidingView, Modal, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import axios from 'axios';
import { ChatResponse, ChatTurn, clearChatHistory, getChatHistory, getChatStatus, sendChatMessage } from '../services/chatService';
import { toggleComparison } from '../services/travelPreferences';

type Message = ChatTurn & { id: number; time: string; result?: ChatResponse };
const colors = {
  blue: '#2879F1', ink: '#16437B', muted: '#536B87', surface: '#FFFFFF',
  background: '#F5F8FA', border: '#D5E5FF', pale: '#EAF2FF', error: '#B42318',
};
const initialSuggestions = ['Gợi ý tour nổi bật', 'Tour dưới 5 triệu', 'Tư vấn tour Đà Nẵng', 'Hướng dẫn đặt tour'];
const clock = () => new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
const welcome = (): Message => ({
  id: 0, role: 'assistant', content: 'Xin chào! Tripi có thể giúp gì cho bạn?\nCùng tìm chuyến đi tiếp theo nhé.', time: clock(),
});

export default function TravelChatbot() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [suggestions, setSuggestions] = useState(initialSuggestions);
  const [messages, setMessages] = useState<Message[]>([welcome()]);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState(false);
  const [mode, setMode] = useState<'gemini' | 'catalog' | 'unknown'>('unknown');
  const [error, setError] = useState('');
  const scroll = useRef<ScrollView>(null);
  const inputRef = useRef<TextInput>(null);
  const sequence = useRef(0);
  const busy = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const retry = useRef<{ message: string; history: ChatTurn[] } | null>(null);
  const small = width < 600;
  const compact = height < 500;

  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!open) return;
    let mounted = true;
    Promise.all([getChatStatus(), getChatHistory()]).then(([status, history]) => {
      if (!mounted) return;
      setMode(status.mode); setSuggestions(status.suggestions);
      if (history.length) {
        setMessages([welcome(), ...history.map((item) => ({ ...item, id: ++sequence.current, time: clock() }))]);
      }
    }).catch(() => { if (mounted) setMode('unknown'); });
    return () => { mounted = false; };
  }, [open]);

  const send = async (text: string, isRetry = false) => {
    if (busy.current || !text.trim()) return;
    const message = text.trim();
    const history = isRetry && retry.current ? retry.current.history : messages
      .filter((item) => item.id !== 0).slice(-12)
      .map(({ role, content }) => ({ role, content: content.slice(0, 4000) }));
    busy.current = true;
    setPending(true);
    setError('');
    retry.current = { message, history };
    if (!isRetry) {
      setMessages((items) => [...items, { id: ++sequence.current, role: 'user', content: message, time: clock() }]);
      setInput('');
    }
    controller.current = new AbortController();
    try {
      const result = await sendChatMessage(message, history, controller.current.signal);
      setMessages((items) => [...items, { id: ++sequence.current, role: 'assistant', content: result.reply, result, time: clock() }]);
      setMode(result.mode);
      setSuggestions(result.suggestions);
      retry.current = null;
    } catch (cause) {
      if (axios.isCancel(cause)) return;
      setError(axios.isAxiosError(cause) && cause.response?.status === 429
        ? 'Bạn đã gửi nhiều tin nhắn. Vui lòng thử lại sau ít phút.'
        : 'Chưa gửi được tin nhắn. Hãy kiểm tra kết nối và thử lại.');
    } finally {
      busy.current = false;
      setPending(false);
    }
  };

  const iconButton = (name: keyof typeof Ionicons.glyphMap, label: string, action: () => void, disabled = false) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={action}
      style={({ pressed }) => [styles.headerButton, { opacity: disabled ? 0.4 : pressed ? 0.7 : 1 }]}>
      <Ionicons name={name} size={22} color={colors.surface} />
    </Pressable>
  );

  if (/^\/(admin|login|register|forgot-password|reset-password)(\/|$)/.test(pathname)) return null;

  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel="Mở trợ lý du lịch Tripi" onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.launcher, { bottom: 84 + insets.bottom, opacity: pressed ? 0.8 : 1 }]}>
        <Ionicons name="chatbubbles-outline" size={26} color={colors.surface} />
        {!small && <Text style={styles.launcherText}>Hỏi Tripi</Text>}
      </Pressable>
      <Modal visible={open} transparent animationType="none" onRequestClose={() => setOpen(false)}
        onShow={() => inputRef.current?.focus()} statusBarTranslucent>
        <View style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Đóng cửa sổ chat" onPress={() => setOpen(false)} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[
            styles.panel,
            { width: small ? width : expanded ? Math.min(800, width - 48) : 448,
              height: small ? height - insets.top - insets.bottom : Math.min(expanded ? 820 : 680, height - 48),
              marginTop: small ? insets.top : 0, marginBottom: small ? insets.bottom : 24,
              marginRight: small ? 0 : 24, borderRadius: small ? 0 : 24 },
          ]}>
            <LinearGradient colors={['#2879F1', '#3996FF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
              <View style={styles.avatar}><Ionicons name="planet-outline" size={30} color={colors.blue} /></View>
              <View style={styles.heading}>
                <Text accessibilityRole="header" style={styles.title}>Tripi</Text>
                <Text style={styles.subtitle}>Trợ lý du lịch của bạn</Text>
              </View>
              {!small && iconButton(expanded ? 'contract-outline' : 'expand-outline', expanded ? 'Thu nhỏ cửa sổ' : 'Phóng to cửa sổ', () => setExpanded(!expanded))}
              {iconButton('chevron-down', 'Thu gọn Tripi', () => setOpen(false))}
              <View pointerEvents="none" style={styles.headerDecoration}><Ionicons name="airplane-outline" size={100} color="rgba(255,255,255,0.13)" /></View>
            </LinearGradient>
            <ScrollView ref={scroll} style={styles.conversation} contentContainerStyle={styles.conversationContent}
              keyboardShouldPersistTaps="handled" onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}>
              <View style={styles.dateRow}><View style={styles.line} /><Text style={styles.date}>Hôm nay</Text><View style={styles.line} /></View>
              <Text style={styles.mode}>{mode === 'gemini' ? 'Được hỗ trợ bởi Gemini' : mode === 'catalog' ? 'Tư vấn từ danh mục tour' : 'Trợ lý tư vấn du lịch'}</Text>
              {messages.map((item) => (
                <View key={item.id} style={[styles.bubble, item.role === 'user' && styles.userBubble]}>
                  {item.role === 'assistant' && <Text style={styles.botName}>Tripi</Text>}
                  <Text selectable style={[styles.message, item.role === 'user' && styles.userText]}>{item.content}</Text>
                  {item.result?.tours.map((tour) => (
                    <View key={tour.id} style={styles.tour}>
                      {tour.image && <Image source={{ uri: tour.image }} style={styles.tourImage} accessibilityLabel={tour.destination} />}
                      <View style={{ flex: 1 }}><Text style={styles.tourName}>{tour.name}</Text>
                        <Text style={styles.tourMeta}>{tour.duration}</Text>
                        <Text style={styles.price}>{tour.pricePerPerson.toLocaleString('vi-VN')} đ/người</Text>
                        {!!tour.nextDeparture && <Text style={styles.tourMeta}>Còn {tour.nextDeparture.availableSeats} chỗ</Text>}
                        <View style={styles.tourActions}>
                          <Pressable onPress={() => { setOpen(false); router.push({ pathname: '/tour-detail', params: { id: tour.id } }); }} style={styles.tourAction}><Text style={styles.tourActionText}>Xem tour</Text></Pressable>
                          <Pressable onPress={() => { setOpen(false); router.push({ pathname: '/booking-form', params: { tourId: tour.id } }); }} style={styles.tourActionPrimary}><Text style={styles.tourActionPrimaryText}>Đặt tour</Text></Pressable>
                          <Pressable accessibilityLabel={`Thêm ${tour.name} vào so sánh`} onPress={async () => { try { await toggleComparison(tour.id); } catch (cause: any) { setError(cause.message); } }} style={styles.compareAction}><Ionicons name="git-compare-outline" size={17} color={colors.blue} /></Pressable>
                        </View>
                      </View>
                    </View>
                  ))}
                  {item.result?.mode === 'catalog' && <Text style={styles.notice}>{item.result.notice}</Text>}
                  <Text style={[styles.time, item.role === 'user' && styles.userText]}>{item.time}</Text>
                </View>
              ))}
              {pending && <View accessibilityLiveRegion="polite" style={styles.typing}>
                <ActivityIndicator color={colors.blue} size="small" /><Text style={styles.mode}>Tripi đang tìm chuyến đi cho bạn…</Text>
              </View>}
              {!!error && <View accessibilityRole="alert" style={styles.errorBox}><Text style={styles.error}>{error}</Text>
                <Pressable accessibilityRole="button" onPress={() => retry.current && send(retry.current.message, true)} style={styles.retry}>
                  <Text style={styles.botName}>Thử gửi lại</Text>
                </Pressable></View>}
            </ScrollView>
            <View style={styles.composer}>
              <View style={styles.tools}>
                <Pressable accessibilityRole="button" accessibilityLabel="Bắt đầu cuộc trò chuyện mới" disabled={pending}
                  style={styles.tool} onPress={async () => { await clearChatHistory(); setMessages([welcome()]); setError(''); retry.current = null; }}>
                  <Ionicons name="refresh-outline" color={colors.muted} size={16} /><Text style={styles.toolText}>Chat mới</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: showSuggestions }} style={styles.tool} onPress={() => setShowSuggestions(!showSuggestions)}>
                  <Text style={styles.toolText}>{showSuggestions ? 'Thu gọn gợi ý' : 'Xem gợi ý'}</Text>
                  <Ionicons name={showSuggestions ? 'chevron-down' : 'chevron-up'} size={16} color={colors.muted} />
                </Pressable>
              </View>
              {showSuggestions && !compact && <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.suggestions}>
                {suggestions.map((text) => <Pressable key={text} accessibilityRole="button" disabled={pending} onPress={() => send(text)}
                  style={({ pressed }) => [styles.suggestion, { opacity: pending ? 0.5 : pressed ? 0.7 : 1 }]}>
                  <Text style={styles.suggestionText}>{text}</Text><Ionicons name="arrow-up-outline" size={15} color={colors.blue} />
                </Pressable>)}
              </ScrollView>}
              {!compact && <Text style={styles.inputLabel}>Bạn muốn khám phá nơi nào?</Text>}
              <View style={styles.inputRow}>
                <TextInput ref={inputRef} accessibilityLabel="Tin nhắn cho Tripi" placeholder="Hỏi Tripi về chuyến đi của bạn…" placeholderTextColor={colors.muted}
                  value={input} onChangeText={setInput} maxLength={2000} multiline style={styles.input} editable={!pending}
                  onKeyPress={(event) => {
                    if (Platform.OS === 'web' && event.nativeEvent.key === 'Enter' && !(event.nativeEvent as unknown as { shiftKey?: boolean }).shiftKey) {
                      event.preventDefault(); send(input);
                    }
                  }} />
                <Pressable accessibilityRole="button" accessibilityLabel="Gửi tin nhắn" disabled={pending || !input.trim()}
                  onPress={() => send(input)} style={({ pressed }) => [styles.send, { opacity: pending || !input.trim() ? 0.4 : pressed ? 0.7 : 1 }]}>
                  <Ionicons name="paper-plane-outline" color={colors.surface} size={23} />
                </Pressable>
              </View>
              {!compact && <Text style={styles.footer}>Tripi có thể trả lời chưa chính xác. Hãy kiểm tra lịch, số chỗ và tổng tiền trước khi đặt.</Text>}
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  launcher: { position: 'absolute', right: 20, zIndex: 100, backgroundColor: colors.blue, borderRadius: 30, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 8, elevation: 6, shadowColor: colors.blue, shadowOpacity: 0.24, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  launcherText: { color: colors.surface, fontWeight: '600', fontSize: 16 },
  overlay: { flex: 1, backgroundColor: 'rgba(15,35,60,0.4)', alignItems: 'flex-end', justifyContent: 'flex-end' },
  panel: { backgroundColor: colors.background, overflow: 'hidden', elevation: 12, shadowColor: '#142B4D', shadowOpacity: 0.2, shadowRadius: 24, shadowOffset: { width: 0, height: 8 } },
  header: { paddingHorizontal: 16, paddingVertical: 20, flexDirection: 'row', alignItems: 'center', gap: 8, overflow: 'hidden', minHeight: 100 },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  heading: { flex: 1, zIndex: 1 },
  title: { fontSize: 28, fontWeight: '800', color: colors.surface },
  subtitle: { fontSize: 12, color: colors.surface, marginTop: 4 },
  headerButton: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  headerDecoration: { position: 'absolute', bottom: -36, right: 24, transform: [{ rotate: '-20deg' }] },
  conversation: { flex: 1 }, conversationContent: { padding: 20, gap: 16 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 12 }, line: { flex: 1, height: 1, backgroundColor: colors.border },
  date: { backgroundColor: colors.pale, color: colors.ink, fontSize: 12, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12 },
  mode: { color: colors.muted, fontSize: 12, textAlign: 'center' },
  bubble: { alignSelf: 'flex-start', maxWidth: '96%', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 24, borderTopLeftRadius: 6, padding: 16, gap: 8 },
  userBubble: { alignSelf: 'flex-end', backgroundColor: '#2165C7', borderColor: '#2165C7', borderTopLeftRadius: 24, borderTopRightRadius: 6 },
  botName: { color: '#235BC3', fontSize: 14, fontWeight: '700' },
  message: { color: colors.ink, fontSize: 16, lineHeight: 25 }, userText: { color: colors.surface },
  time: { fontSize: 11, color: colors.muted, alignSelf: 'flex-end' },
  notice: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 4 },
  tour: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 12, borderTopWidth: 1, borderColor: colors.border },
  tourImage: { width: 56, height: 64, borderRadius: 10 }, tourName: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: colors.ink },
  tourMeta: { fontSize: 12, color: colors.muted, marginTop: 2 }, price: { color: '#235BC3', fontSize: 14, fontWeight: '700', marginTop: 4 },
  tourActions: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 9 },
  tourAction: { minHeight: 38, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  tourActionText: { color: colors.blue, fontSize: 11, fontWeight: '700' },
  tourActionPrimary: { minHeight: 38, paddingHorizontal: 10, borderRadius: 12, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  tourActionPrimaryText: { color: 'white', fontSize: 11, fontWeight: '700' },
  compareAction: { width: 44, height: 44, borderRadius: 14, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  typing: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  errorBox: { padding: 12, borderRadius: 12, backgroundColor: '#FFF0ED' }, error: { fontSize: 14, color: colors.error, lineHeight: 20 }, retry: { paddingVertical: 14, minHeight: 44 },
  composer: { padding: 16, paddingTop: 8, backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderColor: colors.pale },
  tools: { flexDirection: 'row', justifyContent: 'space-between' }, tool: { flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: 44 }, toolText: { fontSize: 12, color: colors.muted },
  suggestions: { gap: 8, paddingBottom: 12 }, suggestion: { flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 44, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.border, borderRadius: 18 }, suggestionText: { color: '#235BC3', fontSize: 13 },
  inputLabel: { color: colors.muted, fontSize: 12, marginBottom: 8 },
  inputRow: { borderWidth: 1, borderColor: colors.border, borderRadius: 28, flexDirection: 'row', alignItems: 'center', padding: 6, backgroundColor: '#F8FBFF', gap: 4 },
  input: { flex: 1, fontSize: 16, lineHeight: 23, color: colors.ink, paddingHorizontal: 12, paddingVertical: 8, maxHeight: 96, minHeight: 44 },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  footer: { fontSize: 11, color: colors.muted, textAlign: 'center', marginTop: 10 },
});
