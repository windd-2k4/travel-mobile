import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { createBooking } from '../services/bookingService';
import { getCurrentUser } from '../services/authService';
import { getServices, Service } from '../services/serviceService';
import { Hotel } from '../services/hotelService';
import { getTourById, Tour, TourDeparture } from '../services/tourService';
import { formatDate, formatMoney } from '../services/formatters';
import { StatePanel, travelColors, travelShadow } from '../components/customer/CustomerUi';

const STEPS = ['Chuyến đi', 'Tiện ích', 'Xác nhận'];

export default function BookingFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tourId: string; hotelId?: string; services?: string }>();
  const [step, setStep] = useState(0);
  const [tour, setTour] = useState<Tour | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [departure, setDeparture] = useState<TourDeparture | null>(null);
  const [people, setPeople] = useState(1);
  const [hotelId, setHotelId] = useState<string | undefined>(params.hotelId);
  const [serviceIds, setServiceIds] = useState<string[]>(params.services?.split(',').filter(Boolean) || []);
  const [contact, setContact] = useState({ name: '', email: '', phone: '', note: '' });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    Promise.all([getTourById(params.tourId), getServices({ limit: 50 }), getCurrentUser()])
      .then(([tourData, serviceData, user]) => {
        if (!mounted) return;
        setTour(tourData);
        setServices(serviceData.results);
        setDeparture(tourData.nextDeparture || tourData.departures?.find((item) => item.availableSeats > 0) || null);
        setContact((current) => ({ ...current, name: user?.name || '', email: user?.email || '', phone: user?.phone || '' }));
      })
      .catch((cause) => mounted && setError(cause.response?.data?.message || 'Không thể tải thông tin đặt tour.'))
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, [params.tourId]);

  const hotels = useMemo(() => (tour?.hotels || []).filter((item): item is Hotel => typeof item === 'object'), [tour]);
  const hotel = hotels.find((item) => item.id === hotelId);
  const extras = services.filter((item) => serviceIds.includes(item.id));
  const nights = departure ? Math.max(1, Math.ceil((new Date(departure.endDate).getTime() - new Date(departure.startDate).getTime()) / 86400000)) : 0;
  const total = (tour?.pricePerPerson || 0) * people + (hotel?.pricePerNight || 0) * nights + extras.reduce((sum, item) => sum + item.price, 0);

  const submit = async () => {
    if (!tour || !departure) return;
    if (!contact.name.trim() || !contact.email.includes('@') || contact.phone.trim().length < 9) {
      setError('Vui lòng nhập đủ họ tên, email và số điện thoại hợp lệ.');
      return;
    }
    try {
      setSubmitting(true); setError('');
      const booking = await createBooking({
        tourId: tour.id, hotelId, services: serviceIds, numberOfPeople: people,
        startDate: departure.startDate, endDate: departure.endDate,
        contactName: contact.name.trim(), contactEmail: contact.email.trim(),
        contactPhone: contact.phone.trim(), notes: contact.note.trim(),
      });
      router.replace({ pathname: '/booking-success', params: { bookingId: booking.id || booking._id || '' } });
    } catch (cause: any) {
      setError(cause.response?.data?.message || 'Không thể tạo đơn. Lịch có thể vừa hết chỗ.');
    } finally { setSubmitting(false); }
  };

  const next = () => {
    setError('');
    if (step === 0 && !departure) return setError('Tour chưa có lịch khởi hành còn chỗ.');
    if (step === 2) return void submit();
    setStep(step + 1);
  };

  if (loading) return <SafeAreaView style={s.center}><ActivityIndicator color={travelColors.primary} /><Text style={s.muted}>Đang chuẩn bị chuyến đi…</Text></SafeAreaView>;
  if (!tour) return <SafeAreaView style={s.safe}><StatePanel icon="cloud-offline-outline" title="Không mở được tour" message={error || 'Tour không tồn tại.'} actionLabel="Quay lại" onAction={() => router.back()} /></SafeAreaView>;

  return <SafeAreaView style={s.safe} edges={['top', 'left', 'right']}>
    <View style={s.header}><Pressable accessibilityLabel="Quay lại" onPress={() => step ? setStep(step - 1) : router.back()} style={s.icon}><Ionicons name="arrow-back" size={22} color={travelColors.ink} /></Pressable><View><Text style={s.title}>Đặt tour</Text><Text style={s.muted}>Bước {step + 1} / 3 · {STEPS[step]}</Text></View></View>
    <View style={s.progress}>{STEPS.map((label, index) => <View key={label} style={s.progressItem}><View style={[s.dot, index <= step && s.dotActive]}>{index < step ? <Ionicons name="checkmark" color="white" size={14} /> : <Text style={[s.dotText, index <= step && s.white]}>{index + 1}</Text>}</View><Text style={[s.progressText, index === step && s.activeText]}>{label}</Text></View>)}</View>
    <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      {step === 0 && <>
        <View style={s.tourCard}>{tour.images?.[0] && <Image source={{ uri: tour.images[0] }} style={s.tourImage} />}<View style={s.flex}><Text style={s.tourName}>{tour.name}</Text><Text style={s.muted}>{tour.destination} · {tour.duration}</Text><Text style={s.price}>{formatMoney(tour.pricePerPerson)}/khách</Text></View></View>
        <Heading icon="calendar-outline" text="Chọn lịch khởi hành" />
        {tour.departures?.filter((item) => item.availableSeats > 0 && new Date(item.startDate) >= new Date()).map((item) => { const id = item.id || item._id; const active = (departure?.id || departure?._id) === id; return <Choice key={id} active={active} icon={active ? 'radio-button-on' : 'radio-button-off'} onPress={() => { setDeparture(item); setPeople(Math.min(people, item.availableSeats)); }} title={`${formatDate(item.startDate)} – ${formatDate(item.endDate)}`} caption={`Còn ${item.availableSeats} chỗ`} />; })}
        <Heading icon="people-outline" text="Số hành khách" />
        <View style={s.counter}><Pressable accessibilityLabel="Giảm số khách" onPress={() => setPeople(Math.max(1, people - 1))} style={s.counterButton}><Ionicons name="remove" size={22} color={travelColors.primary} /></Pressable><View><Text style={s.counterValue}>{people}</Text><Text style={s.muted}>khách</Text></View><Pressable accessibilityLabel="Tăng số khách" onPress={() => setPeople(Math.min(departure?.availableSeats || 1, people + 1))} style={s.counterButton}><Ionicons name="add" size={22} color={travelColors.primary} /></Pressable></View>
      </>}
      {step === 1 && <>
        <Heading icon="bed-outline" text="Khách sạn · không bắt buộc" />
        <Choice active={!hotelId} icon={!hotelId ? 'radio-button-on' : 'radio-button-off'} onPress={() => setHotelId(undefined)} title="Không thêm khách sạn" />
        {hotels.map((item) => <Choice key={item.id} active={hotelId === item.id} icon={hotelId === item.id ? 'radio-button-on' : 'radio-button-off'} onPress={() => setHotelId(item.id)} title={item.name} caption={`${formatMoney(item.pricePerNight)}/đêm · ${item.rating}/5`} />)}
        <Heading icon="sparkles-outline" text="Dịch vụ bổ sung" />
        {services.map((item) => { const active = serviceIds.includes(item.id); return <Choice key={item.id} active={active} icon={active ? 'checkbox' : 'square-outline'} onPress={() => setServiceIds((ids) => active ? ids.filter((id) => id !== item.id) : [...ids, item.id])} title={item.name} caption={formatMoney(item.price)} />; })}
      </>}
      {step === 2 && <>
        <Heading icon="person-outline" text="Thông tin liên hệ" />
        <Field label="Họ và tên" value={contact.name} onChangeText={(name) => setContact({ ...contact, name })} />
        <Field label="Email" value={contact.email} onChangeText={(email) => setContact({ ...contact, email })} keyboardType="email-address" />
        <Field label="Số điện thoại" value={contact.phone} onChangeText={(phone) => setContact({ ...contact, phone })} keyboardType="phone-pad" />
        <Field label="Ghi chú (không bắt buộc)" value={contact.note} onChangeText={(note) => setContact({ ...contact, note })} multiline />
        <View style={s.summary}><Text style={s.summaryTitle}>Tóm tắt đơn</Text><Row label="Tour" value={tour.name} /><Row label="Khởi hành" value={departure ? formatDate(departure.startDate) : '—'} /><Row label="Hành khách" value={`${people} người`} /><Row label="Khách sạn" value={hotel?.name || 'Không chọn'} /><Row label="Dịch vụ" value={extras.length ? `${extras.length} dịch vụ` : 'Không chọn'} /><View style={s.line} /><Row label="Tạm tính" value={formatMoney(total)} strong /><Text style={s.note}>Tổng tiền cuối cùng được máy chủ kiểm tra và tính lại.</Text></View>
      </>}
      {!!error && <View accessibilityRole="alert" style={s.error}><Ionicons name="alert-circle-outline" color={travelColors.danger} size={20} /><Text style={s.errorText}>{error}</Text></View>}
    </ScrollView>
    <View style={s.footer}>{step > 0 && <Pressable onPress={() => setStep(step - 1)} style={s.back}><Text style={s.backText}>Quay lại</Text></Pressable>}<Pressable disabled={submitting} onPress={next} style={[s.next, submitting && s.disabled]}>{submitting ? <ActivityIndicator color="white" /> : <><Text style={s.nextText}>{step === 2 ? 'Xác nhận đặt tour' : 'Tiếp tục'}</Text><Ionicons name="arrow-forward" color="white" size={18} /></>}</Pressable></View>
  </SafeAreaView>;
}

function Heading({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) { return <View style={s.heading}><Ionicons name={icon} size={21} color={travelColors.primary} /><Text style={s.headingText}>{text}</Text></View>; }
function Choice({ active, icon, onPress, title, caption }: { active: boolean; icon: keyof typeof Ionicons.glyphMap; onPress: () => void; title: string; caption?: string }) { return <Pressable onPress={onPress} style={[s.choice, active && s.choiceActive]}><Ionicons name={icon} size={21} color={travelColors.primary} /><View style={s.flex}><Text style={s.choiceTitle}>{title}</Text>{caption && <Text style={s.muted}>{caption}</Text>}</View></Pressable>; }
function Field({ label, ...props }: React.ComponentProps<typeof TextInput> & { label: string }) { return <View style={s.field}><Text style={s.label}>{label}</Text><TextInput {...props} placeholderTextColor="#8A9B95" style={[s.input, props.multiline && s.multiline]} /></View>; }
function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) { return <View style={s.row}><Text style={s.muted}>{label}</Text><Text style={[s.rowValue, strong && s.total]} numberOfLines={2}>{value}</Text></View>; }

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: travelColors.canvas }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: travelColors.canvas }, flex: { flex: 1 }, white: { color: 'white' }, disabled: { opacity: .55 }, activeText: { color: travelColors.primary },
  header: { minHeight: 68, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'white', borderBottomWidth: 1, borderColor: travelColors.line }, icon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: travelColors.soft }, title: { fontSize: 20, fontWeight: '800', color: travelColors.ink }, muted: { color: travelColors.muted, fontSize: 12, lineHeight: 18 },
  progress: { flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 12, backgroundColor: 'white' }, progressItem: { flex: 1, alignItems: 'center', gap: 5 }, dot: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#E3ECE8', alignItems: 'center', justifyContent: 'center' }, dotActive: { backgroundColor: travelColors.primary }, dotText: { fontSize: 12, fontWeight: '800', color: travelColors.muted }, progressText: { fontSize: 10, color: travelColors.muted, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 30, gap: 12 }, tourCard: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: 20, backgroundColor: 'white', borderWidth: 1, borderColor: travelColors.line, ...travelShadow }, tourImage: { width: 88, height: 88, borderRadius: 15 }, tourName: { color: travelColors.ink, fontSize: 16, lineHeight: 21, fontWeight: '800' }, price: { color: travelColors.primary, fontSize: 14, fontWeight: '800', marginTop: 8 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 8 }, headingText: { color: travelColors.ink, fontSize: 16, fontWeight: '800' }, choice: { minHeight: 58, borderRadius: 17, padding: 13, backgroundColor: 'white', borderWidth: 1, borderColor: travelColors.line, flexDirection: 'row', alignItems: 'center', gap: 10 }, choiceActive: { borderColor: travelColors.primary, backgroundColor: travelColors.soft }, choiceTitle: { color: travelColors.ink, fontSize: 14, fontWeight: '700' },
  counter: { minHeight: 78, borderRadius: 20, backgroundColor: 'white', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, borderWidth: 1, borderColor: travelColors.line }, counterButton: { width: 44, height: 44, borderRadius: 15, backgroundColor: travelColors.soft, alignItems: 'center', justifyContent: 'center' }, counterValue: { color: travelColors.ink, fontSize: 24, fontWeight: '800', textAlign: 'center' },
  field: { gap: 6 }, label: { color: travelColors.ink, fontSize: 12, fontWeight: '700' }, input: { minHeight: 50, borderRadius: 15, borderWidth: 1, borderColor: travelColors.line, backgroundColor: 'white', paddingHorizontal: 14, paddingVertical: 12, color: travelColors.ink, fontSize: 15 }, multiline: { minHeight: 88, textAlignVertical: 'top' },
  summary: { marginTop: 8, borderRadius: 22, backgroundColor: 'white', padding: 16, borderWidth: 1, borderColor: travelColors.line, gap: 12, ...travelShadow }, summaryTitle: { color: travelColors.ink, fontSize: 17, fontWeight: '800' }, row: { flexDirection: 'row', justifyContent: 'space-between', gap: 18 }, rowValue: { flex: 1, textAlign: 'right', color: travelColors.ink, fontSize: 13, fontWeight: '700' }, total: { color: travelColors.primary, fontSize: 19 }, line: { height: 1, backgroundColor: travelColors.line }, note: { color: travelColors.muted, fontSize: 10, lineHeight: 15 },
  error: { flexDirection: 'row', gap: 8, borderRadius: 15, padding: 12, backgroundColor: '#FFF0ED' }, errorText: { flex: 1, color: travelColors.danger, fontSize: 13, lineHeight: 19 }, footer: { flexDirection: 'row', gap: 10, padding: 14, paddingBottom: 18, backgroundColor: 'white', borderTopWidth: 1, borderColor: travelColors.line }, back: { minHeight: 52, paddingHorizontal: 22, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: travelColors.soft }, backText: { color: travelColors.primary, fontWeight: '800' }, next: { flex: 1, minHeight: 52, borderRadius: 17, backgroundColor: travelColors.primary, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }, nextText: { color: 'white', fontWeight: '800' },
});
