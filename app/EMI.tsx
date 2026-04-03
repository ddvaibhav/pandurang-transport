import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import NetInfo from "@react-native-community/netinfo";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
    Alert,
    Animated,
    KeyboardAvoidingView,
    Linking,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

// import AdBanner from "../components/AdBanner";
import { getCurrentTimestamp, supabase } from "../supabaseConfig";
import { useTheme } from "./context/ThemeContext";

interface EMI {
    id: string;
    vehicle: string;
    finance?: string;
    emiamount: number;
    emimonth?: string;
    status: string;
    date?: string;
    created_at?: string;
    _synced?: boolean;
}

const EMI_OFFLINE_QUEUE_KEY = 'emis_offline_queue';

export default function VehicleEMI() {
    const { theme } = useTheme();
    const isLight = theme === "light";

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [isOnline, setIsOnline] = useState(true);
    const [syncing, setSyncing] = useState(false);

    const [vehicle, setVehicle] = useState("");
    const [finance, setFinance] = useState("");
    const [emi_amount, setEmiAmount] = useState("");
    const [emimonth, setEmiMonth] = useState("");
    const [status, setStatus] = useState("pending");

    const [emis, setEmis] = useState<EMI[]>([]);
    const [search, setSearch] = useState("");
    const [shareModalVisible, setShareModalVisible] = useState(false);
    const [shareItem, setShareItem] = useState<EMI | null>(null);
    const [showMonthPicker, setShowMonthPicker] = useState(false);
    const [tempDate, setTempDate] = useState(new Date());

    const [formSlide] = useState(new Animated.Value(300));
    const [fadeAnim] = useState(new Animated.Value(0));

    const colors = {
        container: isLight ? "#F8FAFC" : "#0F172A",
        card: isLight ? "#FFFFFF" : "#1E293B",
        border: isLight ? "#E2E8F0" : "#334155",
        inputBg: isLight ? "#FFFFFF" : "#0F172A",
        inputBorder: isLight ? "#E2E8F0" : "#475569",
        text: isLight ? "#1F2937" : "#F8FAFC",
        textSecondary: isLight ? "#6B7280" : "#94A3B8",
        accent: "#38BDF8",
        success: "#4ADE80",
        danger: "#F87171",
        overlay: "rgba(0,0,0,0.7)",
        pendingBadge: "rgba(248, 113, 113, 0.2)",
        paidBadge: "rgba(74, 222, 128, 0.2)",
        vehicleBadge: "rgba(59, 130, 246, 0.2)",
        syncingBadge: "rgba(245, 158, 11, 0.2)",
    };

    const animateFormIn = () => {
        setShowForm(true);
        Animated.parallel([
            Animated.timing(formSlide, { toValue: 0, duration: 300, useNativeDriver: true }),
            Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        ]).start();
    };

    const animateFormOut = () => {
        Animated.parallel([
            Animated.timing(formSlide, { toValue: 300, duration: 250, useNativeDriver: true }),
            Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
        ]).start(() => {
            setShowForm(false);
            resetForm();
        });
    };

    useEffect(() => {
        const unsub = NetInfo.addEventListener((state) => {
            const online = state.isConnected ?? false;
            setIsOnline(online);
            if (online) { syncOfflineEMI(); }
        });
        return unsub;
    }, []);

    const saveEMIToOfflineQueue = async (operation: { type: 'insert' | 'update' | 'delete'; data?: any; id?: string }) => {
        try {
            const existingQueue = await AsyncStorage.getItem(EMI_OFFLINE_QUEUE_KEY);
            const queue = existingQueue ? JSON.parse(existingQueue) : [];
            queue.push({ ...operation, timestamp: Date.now() });
            await AsyncStorage.setItem(EMI_OFFLINE_QUEUE_KEY, JSON.stringify(queue));
        } catch (e) { console.error('Error saving EMI to offline queue:', e); }
    };

    const syncOfflineEMI = async () => {
        try {
            const queueData = await AsyncStorage.getItem(EMI_OFFLINE_QUEUE_KEY);
            if (!queueData) return;
            const queue = JSON.parse(queueData);
            if (queue.length === 0) return;
            setSyncing(true);
            for (const operation of queue) {
                try {
                    if (operation.type === 'insert') {
                        const { error } = await supabase.from("emis").insert([operation.data]);
                        if (error) throw error;
                    } else if (operation.type === 'update') {
                        const { error } = await supabase.from("emis").update(operation.data).eq("id", operation.id);
                        if (error) throw error;
                    } else if (operation.type === 'delete') {
                        const { error } = await supabase.from("emis").delete().eq("id", operation.id);
                        if (error) throw error;
                    }
                } catch (e) { console.error('Error syncing EMI operation:', e); }
            }
            await AsyncStorage.removeItem(EMI_OFFLINE_QUEUE_KEY);
            fetchEmis();
        } catch (e) { console.error('Error syncing EMI offline data:', e); }
        finally { setSyncing(false); }
    };

    useEffect(() => { fetchEmis(); }, []);

    const fetchEmis = async () => {
        const { data, error } = await supabase.from("emis").select("*").order("created_at", { ascending: false });
        if (error) { console.error("Error fetching EMIs:", error); return; }
        setEmis(data || []);
    };

    const resetForm = () => {
        setVehicle("");
        setFinance("");
        setEmiAmount("");
        setEmiMonth("");
        setStatus("pending");
        setEditingId(null);
        setShowForm(false);
    };

    const handleSave = async () => {
        if (!vehicle || !emi_amount) { Alert.alert("Error", "Vehicle & EMI amount required"); return; }
        const payload = { vehicle, finance, emiamount: Number(emi_amount), emimonth, status, date: new Date().toDateString(), created_at: getCurrentTimestamp() };
        animateFormOut();
        if (editingId) {
            setEmis(prev => prev.map(e => e.id === editingId ? { ...e, ...payload, _synced: isOnline } : e) as EMI[]);
        } else {
            const tempId = `temp_${Date.now()}`;
            setEmis(prev => [{ ...payload, id: tempId, _synced: false } as EMI, ...prev]);
        }
        try {
            if (editingId) {
                if (isOnline) {
                    const { error } = await supabase.from("emis").update(payload).eq("id", editingId);
                    if (error) throw error;
                    setEmis(prev => prev.map(e => e.id === editingId ? { ...e, ...payload, _synced: true } : e));
                } else { await saveEMIToOfflineQueue({ type: 'update', data: payload, id: editingId }); }
            } else {
                const tempId = `temp_${Date.now()}`;
                if (isOnline) {
                    const { data, error } = await supabase.from("emis").insert([payload]).select().single();
                    if (error) throw error;
                    setEmis(prev => prev.map(e => e.id === tempId ? { ...data, _synced: true } : e));
                } else { await saveEMIToOfflineQueue({ type: 'insert', data: payload }); }
            }
        } catch (error: any) {
            if (editingId) { setEmis(prev => prev.filter(e => e.id !== editingId)); }
            else { setEmis(prev => prev.filter(e => !e.id?.startsWith('temp_'))); }
            Alert.alert("Error", error.message || "Failed to save EMI");
        }
    };

    const handleEdit = (e: EMI) => {
        setVehicle(e.vehicle);
        setFinance(e.finance || "");
        setEmiAmount(String(e.emiamount));
        setEmiMonth(e.emimonth || "");
        setStatus(e.status);
        setEditingId(e.id);
        animateFormIn();
    };

    const formatMonth = (date: Date) => {
        const monthsArr = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        return `${monthsArr[date.getMonth()]} ${date.getFullYear()}`;
    };

    const handleMonthSelect = (_event: any, selectedDate?: Date) => {
        setShowMonthPicker(false);
        if (selectedDate) {
            setTempDate(selectedDate);
            setEmiMonth(formatMonth(selectedDate));
        }
    };

    const openMonthPicker = () => {
        if (emimonth) {
            const parts = emimonth.split(" ");
            const monthIndex = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].indexOf(parts[0]);
            const year = parseInt(parts[1]);
            if (monthIndex >= 0) {
                setTempDate(new Date(year, monthIndex, 1));
            }
        }
        setShowMonthPicker(true);
    };

    const deleteEmi = (id: string) => {
        Alert.alert("Delete EMI?", "Confirm delete", [
            { text: "Cancel" },
            {
                text: "Delete", style: "destructive", onPress: async () => {
                    const deletedEMI = emis.find(em => em.id === id);
                    setEmis(prev => prev.filter((em) => em.id !== id));
                    try {
                        if (isOnline) {
                            const { error } = await supabase.from("emis").delete().eq("id", id);
                            if (error) throw error;
                        } else { await saveEMIToOfflineQueue({ type: 'delete', id }); }
                    } catch (error: any) {
                        if (deletedEMI) { setEmis(prev => [deletedEMI, ...prev]); }
                        Alert.alert("Error", error.message || "Failed to delete");
                    }
                }
            },
        ]);
    };

    const openShareModal = (e: EMI) => {
        setShareItem(e);
        setShareModalVisible(true);
    };

    const shareEMIWhatsApp = () => {
        if (!shareItem) return;
        const msg = `🚗 Vehicle: ${shareItem.vehicle}\n🏦 Finance: ${shareItem.finance || "-"}\n📅 EMI Month: ${shareItem.emimonth || "-"}\n💰 EMI Amount: ₹${shareItem.emiamount}\n📌 Status: ${shareItem.status.toUpperCase()}`;
        Linking.openURL(`whatsapp://send?text=${encodeURIComponent(msg)}`);
        setShareModalVisible(false);
    };

    const shareEMIEmail = () => {
        if (!shareItem) return;
        const subject = encodeURIComponent(`EMI Details - ${shareItem.vehicle}`);
        const body = `Dear Sir/Madam,\n\nPlease find the EMI details below:\n\nVehicle: ${shareItem.vehicle}\nFinance: ${shareItem.finance || "-"}\nEMI Month: ${shareItem.emimonth || "-"}\nEMI Amount: ₹${shareItem.emiamount}\nStatus: ${shareItem.status.toUpperCase()}\n\nRegards,\nPandurang Transport`;
        Linking.openURL(`mailto:?subject=${subject}&body=${encodeURIComponent(body)}`);
        setShareModalVisible(false);
    };

    const filtered = emis.filter(e => e.vehicle.toLowerCase().includes(search.toLowerCase()));
    const pendingTotal = emis.filter(e => e.status === "pending").reduce((s, e) => s + e.emiamount, 0);
    const paidTotal = emis.filter(e => e.status === "paid").reduce((s, e) => s + e.emiamount, 0);

    return (
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
            <ScrollView style={[styles.container, { backgroundColor: colors.container }]} keyboardShouldPersistTaps="handled">
                {!isOnline && <View style={[styles.offlineBanner, { backgroundColor: isLight ? "#FEF3C7" : "#FACC15" }]}><Text style={[styles.offlineText, { color: isLight ? "#000" : "#000" }]}>📴 Offline Mode – Will sync when online</Text></View>}
                {syncing && <View style={styles.syncingBanner}><Text style={styles.syncingText}>🔄 Syncing offline EMIs...</Text></View>}

                <View style={styles.header}>
                    <Text style={[styles.headerTitle, { color: colors.text }]}>🚗 Vehicle EMI</Text>
                </View>

                <View style={styles.totalsContainer}>
                    <View style={[styles.totalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                        <View style={[styles.pendingIconCircle, { backgroundColor: isLight ? "#FEE2E2" : "rgba(248, 113, 113, 0.2)" }]}><Text style={styles.pendingIcon}>⏳</Text></View>
                        <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>Pending</Text>
                        <Text style={[styles.totalValue, { color: colors.danger }]}>₹ {pendingTotal.toLocaleString()}</Text>
                    </View>
                    <View style={[styles.totalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                        <View style={[styles.paidIconCircle, { backgroundColor: isLight ? "#DCFCE7" : "rgba(74, 222, 128, 0.2)" }]}><Text style={styles.paidIcon}>✅</Text></View>
                        <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>Paid</Text>
                        <Text style={[styles.totalValue, { color: colors.success }]}>₹ {paidTotal.toLocaleString()}</Text>
                    </View>
                </View>

                <View style={[styles.searchContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Text style={styles.searchIcon}>🔍</Text>
                    <TextInput placeholder="Search Vehicle" value={search} onChangeText={setSearch} style={[styles.searchInput, { color: colors.text }]} placeholderTextColor={colors.textSecondary} />
                </View>

                {!showForm ? (
                    <TouchableOpacity onPress={animateFormIn} style={styles.addButton}>
                        <LinearGradient colors={["#3B82F6", "#1D4ED8"]} style={styles.addButtonGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                            <Text style={styles.addButtonText}>+ Add New EMI</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                ) : (
                    <Animated.View style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.border, transform: [{ translateY: formSlide }], opacity: fadeAnim }]}>
                        <View style={styles.formHeader}>
                            <Text style={[styles.formTitle, { color: colors.text }]}>{editingId ? "✏️ Edit EMI" : "➕ Add EMI"}</Text>
                            <TouchableOpacity onPress={animateFormOut}><Text style={[styles.cancelText, { color: colors.textSecondary }]}>✕</Text></TouchableOpacity>
                        </View>
                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>🚗 Vehicle Name / Number *</Text>
                            <TextInput placeholder="Enter vehicle number" value={vehicle} onChangeText={setVehicle} style={[styles.textInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]} placeholderTextColor={colors.textSecondary} />
                        </View>
                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>🏦 Finance Company</Text>
                            <TextInput placeholder="Enter finance company" value={finance} onChangeText={setFinance} style={[styles.textInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]} placeholderTextColor={colors.textSecondary} />
                        </View>
                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>📅 EMI Month</Text>
                            <TouchableOpacity onPress={openMonthPicker} style={[styles.textInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }]}>
                                <Text style={{ color: emimonth ? colors.text : colors.textSecondary, fontSize: 16 }}>{emimonth || "Select month"}</Text>
                                <Text style={{ fontSize: 18 }}>📅</Text>
                            </TouchableOpacity>
                        </View>
                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>💰 EMI Amount (₹) *</Text>
                            <TextInput placeholder="Enter EMI amount" keyboardType="numeric" value={emi_amount} onChangeText={setEmiAmount} style={[styles.textInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]} placeholderTextColor={colors.textSecondary} />
                        </View>
                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>📌 Status</Text>
                            <View style={styles.statusRow}>
                                <TouchableOpacity onPress={() => setStatus("pending")} style={[styles.statusButton, status === "pending" && styles.statusPendingActive, { backgroundColor: isLight ? "#F3F4F6" : "#1E293B", borderColor: colors.border }]}>
                                    <Text style={[styles.statusButtonText, status === "pending" && styles.statusTextActive, { color: status === "pending" ? "#fff" : colors.textSecondary }]}>⏳ Pending</Text>
                                </TouchableOpacity>
                                <TouchableOpacity onPress={() => setStatus("paid")} style={[styles.statusButton, status === "paid" && styles.statusPaidActive, { backgroundColor: isLight ? "#F3F4F6" : "#1E293B", borderColor: colors.border }]}>
                                    <Text style={[styles.statusButtonText, status === "paid" && styles.statusTextActive, { color: status === "paid" ? "#fff" : colors.textSecondary }]}>✅ Paid</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                        <TouchableOpacity onPress={handleSave} style={styles.submitButton}>
                            <LinearGradient colors={["#16A34A", "#15803D"]} style={styles.submitButtonGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                                <Text style={styles.submitText}>{editingId ? "✅ Update EMI" : "💾 Save EMI"}</Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    </Animated.View>
                )}

                {/* Calendar Picker for EMI Month */}
                {showMonthPicker && (
                    <View style={[styles.calendarContainer, { backgroundColor: colors.card }]}>
                        <View style={styles.calendarHeader}>
                            <Text style={[styles.calendarTitle, { color: colors.text }]}>Select EMI Month</Text>
                            <TouchableOpacity onPress={() => setShowMonthPicker(false)}>
                                <Text style={[styles.calendarClose, { color: colors.textSecondary }]}>✕</Text>
                            </TouchableOpacity>
                        </View>
                        <DateTimePicker
                            value={tempDate}
                            mode="date"
                            display={Platform.OS === "android" ? "calendar" : "spinner"}
                            onChange={handleMonthSelect}
                            locale="en-GB"
                            minimumDate={new Date(2020, 0, 1)}
                            maximumDate={new Date(2030, 11, 31)}
                        />
                    </View>
                )}

                {filtered.map(e => (
                    <View key={e.id} style={[styles.emiCard, !e._synced && styles.syncingCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                        {!e._synced && <View style={styles.syncingBadge}><Text style={styles.syncingText}>⏳ Syncing...</Text></View>}
                        <View style={styles.cardHeader}>
                            <View style={[styles.vehicleBadge, { backgroundColor: isLight ? "#DBEAFE" : colors.vehicleBadge }]}><Text style={[styles.vehicleText, { color: isLight ? "#1D4ED8" : "#60A5FA" }]}>🚗 {e.vehicle}</Text></View>
                            <View style={[styles.statusBadge, e.status === "pending" ? styles.pendingBadge : styles.paidBadge]}>
                                <Text style={styles.statusText}>{e.status.toUpperCase()}</Text>
                            </View>
                        </View>
                        <View style={styles.cardDetails}>
                            <View style={styles.detailRow}><Text style={styles.detailIcon}>🏦</Text><Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Finance:</Text><Text style={[styles.detailValue, { color: colors.text }]}>{e.finance || "-"}</Text></View>
                            <View style={styles.detailRow}><Text style={styles.detailIcon}>📅</Text><Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Month:</Text><Text style={[styles.detailValue, { color: colors.text }]}>{e.emimonth || "-"}</Text></View>
                        </View>
                        <View style={[styles.amountRow, { backgroundColor: isLight ? "#F8FAFC" : "#0F172A" }]}>
                            <Text style={[styles.amountLabel, { color: colors.textSecondary }]}>EMI Amount</Text>
                            <Text style={[styles.amountValue, e.status === "pending" ? styles.pendingAmount : styles.paidAmount]}>₹ {e.emiamount.toLocaleString()}</Text>
                        </View>
                        <View style={[styles.cardActions, { borderTopColor: colors.border }]}>
                            <TouchableOpacity style={styles.actionButton} onPress={() => handleEdit(e)}><Text style={[styles.editText, { color: isLight ? "#2563EB" : "#60A5FA" }]}>✏️ Edit</Text></TouchableOpacity>
                            <TouchableOpacity style={styles.actionButton} onPress={() => deleteEmi(e.id)}><Text style={[styles.deleteText, { color: colors.danger }]}>🗑 Delete</Text></TouchableOpacity>
                            <TouchableOpacity style={[styles.actionButton, styles.shareAction, { backgroundColor: isLight ? "#DCFCE7" : "rgba(74, 222, 128, 0.2)" }]} onPress={() => openShareModal(e)}><Text style={[styles.shareText, { color: colors.success }]}>📤 Share</Text></TouchableOpacity>
                        </View>
                    </View>
                ))}

                <Modal visible={shareModalVisible} transparent animationType="fade">
                    <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
                        <View style={[styles.shareModalContent, { backgroundColor: colors.card, borderColor: colors.border }]}>
                            <Text style={[styles.shareModalTitle, { color: colors.text }]}>Share EMI</Text>
                            <TouchableOpacity onPress={shareEMIWhatsApp} style={styles.whatsappButton}><Text style={styles.whatsappText}>📱 Share on WhatsApp</Text></TouchableOpacity>
                            <TouchableOpacity onPress={shareEMIEmail} style={styles.emailButton}><Text style={styles.emailText}>✉️ Share via Email</Text></TouchableOpacity>
                            <TouchableOpacity onPress={() => setShareModalVisible(false)} style={[styles.cancelShareButton, { backgroundColor: isLight ? "#F3F4F6" : "#334155" }]}><Text style={[styles.cancelShareText, { color: colors.textSecondary }]}>Cancel</Text></TouchableOpacity>
                        </View>
                    </View>
                </Modal>


            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 16 },
    offlineBanner: { padding: 10, borderRadius: 10, marginBottom: 12 },
    offlineText: { textAlign: "center", fontWeight: "600" },
    syncingBanner: { backgroundColor: "#3B82F6", padding: 10, borderRadius: 10, marginBottom: 12 },
    syncingText: { textAlign: "center", color: "#fff", fontWeight: "600" },
    header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
    headerTitle: { fontSize: 26, fontWeight: "800" },
    totalsContainer: { flexDirection: "row", gap: 12, marginBottom: 16 },
    totalCard: { flex: 1, borderRadius: 14, padding: 14, alignItems: "center", borderWidth: 1 },
    pendingIconCircle: { width: 40, height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center", marginBottom: 8 },
    pendingIcon: { fontSize: 18 },
    paidIconCircle: { width: 40, height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center", marginBottom: 8 },
    paidIcon: { fontSize: 18 },
    totalLabel: { fontSize: 13, marginBottom: 4 },
    totalValue: { fontSize: 18, fontWeight: "800" },
    searchContainer: { flexDirection: "row", alignItems: "center", borderRadius: 12, paddingHorizontal: 14, marginBottom: 16, borderWidth: 1 },
    searchIcon: { fontSize: 16, marginRight: 10 },
    searchInput: { flex: 1, paddingVertical: 12, fontSize: 16 },
    addButton: { marginBottom: 16, borderRadius: 14, overflow: "hidden" },
    addButtonGradient: { padding: 16, alignItems: "center" },
    addButtonText: { color: "#fff", textAlign: "center", fontWeight: "700", fontSize: 16 },
    formCard: { borderRadius: 16, padding: 20, marginBottom: 16, borderWidth: 1 },
    formHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
    formTitle: { fontSize: 20, fontWeight: "700" },
    cancelText: { fontSize: 20, padding: 4 },
    inputGroup: { marginBottom: 16 },
    inputLabel: { fontSize: 14, fontWeight: "600", marginBottom: 8 },
    textInput: { borderWidth: 1, borderRadius: 10, padding: 14, fontSize: 16 },
    statusRow: { flexDirection: "row", gap: 10 },
    statusButton: { flex: 1, padding: 14, borderRadius: 10, alignItems: "center", borderWidth: 1 },
    statusPendingActive: { backgroundColor: "#DC2626" },
    statusPaidActive: { backgroundColor: "#16A34A" },
    statusButtonText: { fontWeight: "600" },
    statusTextActive: { color: "#fff" },
    submitButton: { borderRadius: 12, overflow: "hidden", marginTop: 8 },
    submitButtonGradient: { padding: 16, alignItems: "center" },
    submitText: { color: "#fff", fontWeight: "700", fontSize: 16 },
    emiCard: { borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1 },
    syncingCard: { borderColor: "#F59E0B" },
    syncingBadge: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, marginBottom: 8 },
    cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
    vehicleBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
    vehicleText: { fontWeight: "800", fontSize: 15 },
    statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    pendingBadge: { backgroundColor: "rgba(248, 113, 113, 0.2)" },
    paidBadge: { backgroundColor: "rgba(74, 222, 128, 0.2)" },
    statusText: { fontSize: 11, fontWeight: "700" },
    cardDetails: { marginBottom: 10 },
    detailRow: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
    detailIcon: { fontSize: 14, width: 24 },
    detailLabel: { fontSize: 13, marginRight: 6 },
    detailValue: { fontSize: 13, fontWeight: "600" },
    amountRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 12, borderRadius: 10, marginBottom: 10 },
    amountLabel: { fontSize: 13 },
    amountValue: { fontSize: 20, fontWeight: "800" },
    pendingAmount: { color: "#F87171" },
    paidAmount: { color: "#4ADE80" },
    cardActions: { flexDirection: "row", borderTopWidth: 1, paddingTop: 10 },
    actionButton: { flex: 1, alignItems: "center", paddingVertical: 8 },
    editText: { fontWeight: "600", fontSize: 13 },
    deleteText: { fontWeight: "600", fontSize: 13 },
    shareAction: { borderRadius: 6 },
    shareText: { fontWeight: "600", fontSize: 13 },
    modalOverlay: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20 },
    shareModalContent: { padding: 24, borderRadius: 16, width: "85%", alignItems: "center", borderWidth: 1 },
    shareModalTitle: { fontSize: 20, fontWeight: "700", marginBottom: 20 },
    whatsappButton: { backgroundColor: "#25D366", padding: 14, borderRadius: 10, width: "100%", alignItems: "center", marginBottom: 10 },
    whatsappText: { color: "#fff", fontWeight: "600", fontSize: 16 },
    emailButton: { backgroundColor: "#EA4335", padding: 14, borderRadius: 10, width: "100%", alignItems: "center", marginBottom: 10 },
    emailText: { color: "#fff", fontWeight: "600", fontSize: 16 },
    cancelShareButton: { padding: 12, borderRadius: 8, width: "100%", alignItems: "center", marginTop: 8 },
    cancelShareText: { fontWeight: "600" },
    calendarContainer: { marginBottom: 16, borderRadius: 16, padding: 16, borderWidth: 1 },
    calendarHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
    calendarTitle: { fontSize: 18, fontWeight: "700" },
    calendarClose: { fontSize: 20, padding: 4 },
});

