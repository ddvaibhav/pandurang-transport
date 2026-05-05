import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Alert,
    Linking,
    Modal,
    StyleSheet,
    Animated,
    KeyboardAvoidingView,
} from "react-native";
import { useRouter } from "expo-router";
import NetInfo from "@react-native-community/netinfo";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";

import { supabase, getCurrentTimestamp } from "../supabaseConfig";
import { useTheme } from "./context/ThemeContext";
// import AdBanner from "../components/AdBanner";

interface PaymentRecord {
    id: string;
    company: string;
    billno?: string;
    amount: number;
    status: string;
    date?: string;
    created_at?: string;
    _synced?: boolean;
}

interface Company {
    name: string;
}

const DEFAULT_COMPANIES = [
    "Garware Fulflex Pvt Ltd",
    "Kohinoor Ropes Ltd",
    "Giiava India Pvt Ltd",
    "Desai Foods Pvt Ltd",
    "Metro Shoes Ltd",
    "Relaxo Footwears Ltd",
    "Liberty Shoes Ltd",
    "Bata India Ltd",
    "Mahindra Logistics",
    "Tata Motors",
    "Ashok Leyland",
    "Other",
];

const PAYMENT_OFFLINE_QUEUE_KEY = 'payments_offline_queue';

export default function Payment() {
    const router = useRouter();
    const { theme } = useTheme();
    const isLight = theme === "light";

    const [companies, setCompanies] = useState<string[]>(DEFAULT_COMPANIES);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [isOnline, setIsOnline] = useState(true);
    const [syncing, setSyncing] = useState(false);

    const [company, setCompany] = useState("");
    const [billno, setBillno] = useState("");
    const [amount, setAmount] = useState("");
    const [status, setStatus] = useState("pending");

    const [showCompanyOptions, setShowCompanyOptions] = useState(false);
    const [payments, setPayments] = useState<PaymentRecord[]>([]);
    const [latestPayment, setLatestPayment] = useState<PaymentRecord | null>(null);
    const [search, setSearch] = useState("");
    const [shareModalVisible, setShareModalVisible] = useState(false);
    const [shareItem, setShareItem] = useState<PaymentRecord | null>(null);
    
    const [testResults, setTestResults] = useState<string[]>([]);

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
            if (online) { syncOfflinePayments(); }
        });
        return unsub;
    }, []);

    const savePaymentToOfflineQueue = async (operation: { type: 'insert' | 'update' | 'delete'; data?: any; id?: string }) => {
        try {
            const existingQueue = await AsyncStorage.getItem(PAYMENT_OFFLINE_QUEUE_KEY);
            const queue = existingQueue ? JSON.parse(existingQueue) : [];
            queue.push({ ...operation, timestamp: Date.now() });
            await AsyncStorage.setItem(PAYMENT_OFFLINE_QUEUE_KEY, JSON.stringify(queue));
        } catch (e) { console.error('Error saving payment to offline queue:', e); }
    };

    const syncOfflinePayments = async () => {
        try {
            const queueData = await AsyncStorage.getItem(PAYMENT_OFFLINE_QUEUE_KEY);
            if (!queueData) return;
            const queue = JSON.parse(queueData);
            if (queue.length === 0) return;
            setSyncing(true);
            for (const operation of queue) {
                try {
                    if (operation.type === 'insert') {
                        const { error } = await supabase.from("payments").insert([operation.data]);
                        if (error) throw error;
                    } else if (operation.type === 'update') {
                        const { error } = await supabase.from("payments").update(operation.data).eq("id", operation.id);
                        if (error) throw error;
                    } else if (operation.type === 'delete') {
                        const { error } = await supabase.from("payments").delete().eq("id", operation.id);
                        if (error) throw error;
                    }
                } catch (e) { console.error('Error syncing payment operation:', e); }
            }
            await AsyncStorage.removeItem(PAYMENT_OFFLINE_QUEUE_KEY);
            fetchPayments();
        } catch (e) { console.error('Error syncing payment offline data:', e); }
        finally { setSyncing(false); }
    };

    useEffect(() => { fetchPayments(); }, []);
    useEffect(() => { fetchCompanies(); }, []);

const fetchPayments = async () => {
        try {
            const { data, error } = await supabase.from("payments").select("*").order("created_at", { ascending: false });
            if (error) { 
                console.error("Error fetching payments:", error);
                Alert.alert("Database Error", `Payments fetch failed:\n${error.message}\n\nCode: ${error.code || 'N/A'}\nStatus: ${error.status || 'N/A'}`);
                setPayments([]); // Ensure UI shows offline mode
                return; 
            }
            setPayments(data || []);
            setLatestPayment(data?.[0] || null);
        } catch (e) {
            console.error("Unexpected error in fetchPayments:", e);
            Alert.alert("Connection Error", "Failed to connect to database. Check internet.");
            setPayments([]);
        }
    };

const fetchCompanies = async () => {
        try {
            const { data, error } = await supabase.from("companies").select("name");
            if (error) { 
                console.error("Error fetching companies:", error);
                Alert.alert("Database Error", `Companies fetch failed:\n${error.message}\n\nCode: ${error.code || 'N/A'}\nStatus: ${error.status || 'N/A'}`);
                setCompanies(DEFAULT_COMPANIES); // Fallback to defaults
                return; 
            }
            const companyNames = (data || []).map((c: Company) => c.name);
            const allCompanies = [...new Set([...DEFAULT_COMPANIES, ...companyNames])];
            setCompanies(allCompanies);
        } catch (e) {
            console.error("Unexpected error in fetchCompanies:", e);
            Alert.alert("Connection Error", "Failed to connect to database.");
            setCompanies(DEFAULT_COMPANIES);
        }
    };

    const testDBConnection = async () => {
        try {
            await testSupabaseConnection();
            Alert.alert("✅ DB Test Complete", "Check console logs above.\n\n❌ = Deploy supabase_schema_latest.sql\n✅ = Tables accessible");
        } catch (error) {
            Alert.alert("❌ Test Failed", `Connection issue:\n${error}`);
        }
    };

    const resetForm = () => {
        setCompany("");
        setBillno("");
        setAmount("");
        setStatus("pending");
        setEditingId(null);
        setShowCompanyOptions(false);
    };

    const handleSave = async () => {
        if (!company || !amount) {
            Alert.alert("Error", "Company & Amount required");
            return;
        }

        // Save new company if it doesn't exist (with offline support)
        if (!companies.includes(company) && company !== "") {
            try {
                if (isOnline) {
                    await supabase.from("companies").insert([{ name: company }]);
                } else {
                    // Save to offline queue for later sync
                    const companyQueueKey = 'companies_offline_queue';
                    const existingQueue = await AsyncStorage.getItem(companyQueueKey);
                    const queue = existingQueue ? JSON.parse(existingQueue) : [];
                    queue.push({ name: company, timestamp: Date.now() });
                    await AsyncStorage.setItem(companyQueueKey, JSON.stringify(queue));
                }
            } catch (e) {
                console.error('Error saving company:', e);
            }
        }

        const payload = {
            company,
            billno,
            amount: Number(amount),
            status,
            date: new Date().toDateString(),
            created_at: getCurrentTimestamp(),
        };

        animateFormOut();

        if (editingId) {
            setPayments(prev => prev.map(p => p.id === editingId ? { ...p, ...payload, _synced: isOnline } : p) as PaymentRecord[]);
        } else {
            const tempId = `temp_${Date.now()}`;
            setPayments(prev => [{ ...payload, id: tempId, _synced: false } as PaymentRecord, ...prev]);
        }

        try {
            if (editingId) {
                if (isOnline) {
                    const result = await supabase.from("payments").update(payload).eq("id", editingId);
                    if (result.error) throw result.error;
                    setPayments(prev => prev.map(p => p.id === editingId ? { ...p, ...payload, _synced: true } : p));
                } else { await savePaymentToOfflineQueue({ type: 'update', data: payload, id: editingId }); }
            } else {
                const tempId = `temp_${Date.now()}`;
                if (isOnline) {
                    const { data, error } = await supabase.from("payments").insert([payload]).select().single();
                    if (error) throw error;
                    setPayments(prev => prev.map(p => p.id === tempId ? { ...data, _synced: true } : p));
                } else { await savePaymentToOfflineQueue({ type: 'insert', data: payload }); }
            }
            fetchPayments();
            fetchCompanies();
        } catch (error: any) {
            if (editingId) { setPayments(prev => prev.filter(p => p.id !== editingId)); }
            else { setPayments(prev => prev.filter(p => !p.id?.startsWith('temp_'))); }
            Alert.alert("Error", error.message || "Failed to save payment");
        }
    };

    const handleEdit = (p: PaymentRecord) => {
        setCompany(p.company);
        setBillno(p.billno || "");
        setAmount(String(p.amount));
        setStatus(p.status);
        setEditingId(p.id);
        setShowCompanyOptions(false);
        animateFormIn();
    };

    const deletePayment = (id: string) => {
        Alert.alert("Delete", "Confirm delete?", [
            { text: "Cancel" },
            {
                text: "Delete",
                style: "destructive",
                onPress: async () => {
                    const deletedPayment = payments.find(p => p.id === id);
                    setPayments(prev => prev.filter((p) => p.id !== id));
                    try {
                        if (isOnline) {
                            const { error } = await supabase.from("payments").delete().eq("id", id);
                            if (error) throw error;
                        } else { await savePaymentToOfflineQueue({ type: 'delete', id }); }
                    } catch (error: any) {
                        if (deletedPayment) { setPayments(prev => [deletedPayment, ...prev]); }
                        Alert.alert("Error", error.message || "Failed to delete");
                    }
                },
            },
        ]);
    };

    const sharePayment = (p: PaymentRecord) => {
        setShareItem(p);
        setShareModalVisible(true);
    };

    const sharePaymentWhatsApp = () => {
        if (!shareItem) return;
        const msg = `📄 Bill No: ${shareItem.billno || "-"}\n🏢 Company: ${shareItem.company}\n📅 Date: ${shareItem.date}\n💰 Amount: ₹${shareItem.amount}\n📌 Status: ${shareItem.status.toUpperCase()}`;
        Linking.openURL(`whatsapp://send?text=${encodeURIComponent(msg)}`);
        setShareModalVisible(false);
    };

    const sharePaymentEmail = () => {
        if (!shareItem) return;
        const subject = encodeURIComponent(`Payment Details - ${shareItem.company}`);
        const body = `Dear Sir/Madam,\n\nPlease find the payment details below:\n\nBill No: ${shareItem.billno || "-"}\nCompany: ${shareItem.company}\nDate: ${shareItem.date}\nAmount: ₹${shareItem.amount}\nStatus: ${shareItem.status.toUpperCase()}\n\nRegards,\nPandurang Transport`;
        Linking.openURL(`mailto:?subject=${subject}&body=${encodeURIComponent(body)}`);
        setShareModalVisible(false);
    };

    const filteredPayments = payments.filter(p => {
        if (!search) return true;
        const searchLower = search.toLowerCase();
        const matchesCompany = p.company.toLowerCase().includes(searchLower);
        const matchesBillNo = p.billno?.toLowerCase().includes(searchLower);
        const matchesDate = p.date?.toLowerCase().includes(searchLower);
        const matchesAmount = String(p.amount).includes(searchLower);
        return matchesCompany || matchesBillNo || matchesDate || matchesAmount;
    });
    const pendingTotal = payments.filter(p => p.status === "pending").reduce((s, p) => s + p.amount, 0);
    const receivedTotal = payments.filter(p => p.status === "received").reduce((s, p) => s + p.amount, 0);

    return (
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
            <ScrollView style={[styles.container, { backgroundColor: colors.container }]} keyboardShouldPersistTaps="handled">
                {!isOnline && (
                    <View style={styles.offlineBanner}><Text style={styles.offlineText}>📴 Offline Mode – Will sync when online</Text></View>
                )}
                {syncing && (
                    <View style={styles.syncingBanner}><Text style={styles.syncingText}>🔄 Syncing offline payments...</Text></View>
                )}
                <View style={styles.header}>
                <Text style={[styles.headerTitle, { color: colors.text }]}>💰 Payments</Text>
                <TouchableOpacity onPress={testDBConnection} style={[styles.testButton, { backgroundColor: isLight ? "#F0F9FF" : "#1E3A8A", borderColor: "#0EA5E9" }]}>
                    <Text style={[styles.testButtonText, { color: "#0369A1" }]}>🧪 Test DB</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => router.push("/payment-records")} style={[styles.recordsButton, { backgroundColor: isLight ? "#F3F4F6" : "#1E293B", borderColor: colors.border }]}>
                    <Text style={[styles.recordsText, { color: colors.text }]}>📂 Old Records</Text>
                </TouchableOpacity>
            </View>
                {latestPayment && (
                    <View style={[styles.latestPaymentCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                        <View style={styles.latestBadge}><Text style={styles.latestText}>🆕 Latest Payment</Text></View>
                        <Text style={[styles.latestDate, { color: colors.textSecondary }]}>{latestPayment.date}</Text>
                        <Text style={[styles.latestCompany, { color: colors.text }]}>{latestPayment.company}</Text>
                        <View style={styles.latestAmountRow}>
                            <Text style={[styles.latestAmount, { color: colors.text }]}>₹ {latestPayment.amount.toLocaleString()}</Text>
                            <View style={[styles.statusBadge, latestPayment.status === "pending" ? styles.pendingBadge : styles.receivedBadge]}>
                                <Text style={styles.statusText}>{latestPayment.status.toUpperCase()}</Text>
                            </View>
                        </View>
                    </View>
                )}
                <View style={[styles.searchContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Text style={styles.searchIcon}>🔍</Text>
                    <TextInput placeholder="Search by company, bill no, date, amount..." value={search} onChangeText={setSearch} style={[styles.searchInput, { color: colors.text }]} placeholderTextColor={colors.textSecondary} />
                </View>
                <View style={styles.totalsContainer}>
                    <View style={[styles.totalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                        <View style={styles.pendingIconCircle}><Text style={styles.pendingIcon}>⏳</Text></View>
                        <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>Pending</Text>
                        <Text style={[styles.totalValue, { color: colors.danger }]}>₹ {pendingTotal.toLocaleString()}</Text>
                    </View>
                    <View style={[styles.totalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                        <View style={styles.receivedIconCircle}><Text style={styles.receivedIcon}>✅</Text></View>
                        <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>Received</Text>
                        <Text style={[styles.totalValue, { color: colors.success }]}>₹ {receivedTotal.toLocaleString()}</Text>
                    </View>
                </View>
                {!showForm ? (
                    <TouchableOpacity onPress={animateFormIn} style={styles.addButton}>
                        <LinearGradient colors={["#3B82F6", "#1D4ED8"]} style={styles.addButtonGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                            <Text style={styles.addButtonText}>+ Add New Payment</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                ) : (
                    <Animated.View style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.border, transform: [{ translateY: formSlide }], opacity: fadeAnim }]}>
                        <View style={styles.formHeader}>
                            <Text style={[styles.formTitle, { color: colors.text }]}>{editingId ? "✏️ Edit Payment" : "➕ Add Payment"}</Text>
                            <TouchableOpacity onPress={animateFormOut}><Text style={[styles.cancelText, { color: colors.textSecondary }]}>✕</Text></TouchableOpacity>
                        </View>
                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>🏢 Company Name *</Text>
                            <TextInput placeholder="Enter company name" value={company} onChangeText={(t) => { setCompany(t); setShowCompanyOptions(true); }} onFocus={() => setShowCompanyOptions(true)} style={[styles.textInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]} placeholderTextColor={colors.textSecondary} />
                            {showCompanyOptions && (
                                <View style={[styles.optionsDropdown, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                                    {companies.filter(c => c.toLowerCase().includes(company.toLowerCase())).map(c => (
                                        <TouchableOpacity key={c} onPress={() => { setCompany(c); setShowCompanyOptions(false); }} style={styles.optionItem}>
                                            <Text style={[styles.optionText, { color: colors.text }]}>{c}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            )}
                        </View>
                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>📄 Bill Number</Text>
                            <TextInput placeholder="Enter bill number" value={billno} onChangeText={setBillno} style={[styles.textInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]} placeholderTextColor={colors.textSecondary} />
                        </View>
                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>💰 Amount (₹) *</Text>
                            <TextInput placeholder="Enter amount" keyboardType="numeric" value={amount} onChangeText={setAmount} style={[styles.textInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]} placeholderTextColor={colors.textSecondary} />
                        </View>
                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>📌 Status</Text>
                            <View style={styles.statusRow}>
                                <TouchableOpacity onPress={() => setStatus("pending")} style={[styles.statusButton, status === "pending" && styles.statusPendingActive, { backgroundColor: isLight ? "#F3F4F6" : "#1E293B", borderColor: colors.border }]}>
                                    <Text style={[styles.statusButtonText, status === "pending" && styles.statusTextActive, { color: status === "pending" ? "#fff" : colors.textSecondary }]}>⏳ Pending</Text>
                                </TouchableOpacity>
                                <TouchableOpacity onPress={() => setStatus("received")} style={[styles.statusButton, status === "received" && styles.statusReceivedActive, { backgroundColor: isLight ? "#F3F4F6" : "#1E293B", borderColor: colors.border }]}>
                                    <Text style={[styles.statusButtonText, status === "received" && styles.statusTextActive, { color: status === "received" ? "#fff" : colors.textSecondary }]}>✅ Received</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                        <View style={styles.formButtons}>
                            <TouchableOpacity onPress={handleSave} style={styles.submitButton}>
                                <LinearGradient colors={["#16A34A", "#15803D"]} style={styles.submitButtonGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                                    <Text style={styles.submitText}>{editingId ? "✅ Update" : "💾 Save Payment"}</Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>
                    </Animated.View>
                )}
                {filteredPayments.map(p => (
                    <View key={p.id} style={[styles.paymentCard, !p._synced && styles.syncingCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                        {!p._synced && <View style={styles.syncingBadge}><Text style={styles.syncingText}>⏳ Syncing...</Text></View>}
                        <View style={styles.cardHeader}>
                            <View style={styles.companyBadge}><Text style={styles.companyText}>{p.company}</Text></View>
                            <View style={[styles.statusBadge, p.status === "pending" ? styles.pendingBadge : styles.receivedBadge]}>
                                <Text style={styles.statusText}>{p.status.toUpperCase()}</Text>
                            </View>
                        </View>
                        <View style={styles.cardDetails}>
                            <View style={styles.detailRow}><Text style={styles.detailIcon}>📄</Text><Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Bill No:</Text><Text style={[styles.detailValue, { color: colors.text }]}>{p.billno || "-"}</Text></View>
                            <View style={styles.detailRow}><Text style={styles.detailIcon}>📅</Text><Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Date:</Text><Text style={[styles.detailValue, { color: colors.text }]}>{p.date}</Text></View>
                        </View>
                        <View style={styles.amountRow}>
                            <Text style={[styles.amountLabel, { color: colors.textSecondary }]}>Amount</Text>
                            <Text style={[styles.amountValue, { color: p.status === "pending" ? colors.danger : colors.success }]}>₹ {p.amount.toLocaleString()}</Text>
                        </View>
                        <View style={[styles.cardActions, { borderTopColor: colors.border }]}>
                            <TouchableOpacity style={styles.actionButton} onPress={() => handleEdit(p)}><Text style={[styles.editText, { color: "#60A5FA" }]}>✏️ Edit</Text></TouchableOpacity>
                            <TouchableOpacity style={styles.actionButton} onPress={() => deletePayment(p.id)}><Text style={[styles.deleteText, { color: colors.danger }]}>🗑 Delete</Text></TouchableOpacity>
                            <TouchableOpacity style={[styles.actionButton, styles.shareAction]} onPress={() => sharePayment(p)}><Text style={[styles.shareText, { color: colors.success }]}>📤 Share</Text></TouchableOpacity>
                        </View>
                    </View>
                ))}
                <Modal visible={shareModalVisible} transparent animationType="fade">
                    <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
                        <View style={[styles.shareModalContent, { backgroundColor: colors.card, borderColor: colors.border }]}>
                            <Text style={[styles.shareModalTitle, { color: colors.text }]}>Share Payment</Text>
                            <TouchableOpacity onPress={sharePaymentWhatsApp} style={styles.whatsappButton}><Text style={styles.whatsappText}>📱 Share on WhatsApp</Text></TouchableOpacity>
                            <TouchableOpacity onPress={sharePaymentEmail} style={styles.emailButton}><Text style={styles.emailText}>✉️ Share via Email</Text></TouchableOpacity>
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
    offlineBanner: { backgroundColor: "#FACC15", padding: 10, borderRadius: 10, marginBottom: 12 },
    offlineText: { textAlign: "center", fontWeight: "600", color: "#000" },
    syncingBanner: { backgroundColor: "#3B82F6", padding: 10, borderRadius: 10, marginBottom: 12 },
    syncingText: { textAlign: "center", color: "#fff", fontWeight: "600" },
    header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
    headerTitle: { fontSize: 26, fontWeight: "800" },
    recordsButton: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
    recordsText: { fontWeight: "600", fontSize: 13 },
    latestPaymentCard: { padding: 16, borderRadius: 16, marginBottom: 16, borderWidth: 1 },
    latestBadge: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, marginBottom: 8, backgroundColor: "rgba(59, 130, 246, 0.3)" },
    latestText: { color: "#60A5FA", fontWeight: "700", fontSize: 12 },
    latestDate: { fontSize: 13, marginBottom: 4 },
    latestCompany: { fontSize: 18, fontWeight: "800", marginBottom: 8 },
    latestAmountRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    latestAmount: { fontSize: 22, fontWeight: "800" },
    statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    pendingBadge: { backgroundColor: "rgba(248, 113, 113, 0.2)" },
    receivedBadge: { backgroundColor: "rgba(74, 222, 128, 0.2)" },
    statusText: { fontSize: 11, fontWeight: "700" },
    searchContainer: { flexDirection: "row", alignItems: "center", borderRadius: 12, paddingHorizontal: 14, marginBottom: 16, borderWidth: 1 },
    searchIcon: { fontSize: 16, marginRight: 10 },
    searchInput: { flex: 1, paddingVertical: 12, fontSize: 16 },
    totalsContainer: { flexDirection: "row", gap: 12, marginBottom: 16 },
    totalCard: { flex: 1, borderRadius: 14, padding: 14, alignItems: "center", borderWidth: 1 },
    pendingIconCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(248, 113, 113, 0.2)", justifyContent: "center", alignItems: "center", marginBottom: 8 },
    pendingIcon: { fontSize: 18 },
    receivedIconCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(74, 222, 128, 0.2)", justifyContent: "center", alignItems: "center", marginBottom: 8 },
    receivedIcon: { fontSize: 18 },
    totalLabel: { fontSize: 13, marginBottom: 4 },
    totalValue: { fontSize: 18, fontWeight: "800" },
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
    optionsDropdown: { borderWidth: 1, borderRadius: 10, marginTop: 4, maxHeight: 150 },
    optionItem: { paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1 },
    optionText: { fontSize: 14 },
    statusRow: { flexDirection: "row", gap: 10 },
    statusButton: { flex: 1, padding: 14, borderRadius: 10, alignItems: "center", borderWidth: 1 },
    statusPendingActive: { backgroundColor: "#DC2626" },
    statusReceivedActive: { backgroundColor: "#16A34A" },
    statusButtonText: { fontWeight: "600" },
    statusTextActive: { color: "#fff" },
    formButtons: { marginTop: 10 },
    submitButton: { borderRadius: 12, overflow: "hidden" },
    submitButtonGradient: { padding: 16, alignItems: "center" },
    submitText: { color: "#fff", fontWeight: "700", fontSize: 16 },
    paymentCard: { borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1 },
    syncingCard: { borderColor: "#F59E0B" },
    syncingBadge: { alignSelf: "flex-start", backgroundColor: "rgba(245, 158, 11, 0.2)", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, marginBottom: 8 },
    cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
    companyBadge: { backgroundColor: "rgba(59, 130, 246, 0.2)", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
    companyText: { fontWeight: "800", color: "#60A5FA", fontSize: 15 },
    cardDetails: { marginBottom: 10 },
    detailRow: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
    detailIcon: { fontSize: 14, width: 24 },
    detailLabel: { fontSize: 13, marginRight: 6 },
    detailValue: { fontSize: 13, fontWeight: "600" },
    amountRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 12, borderRadius: 10, marginBottom: 10 },
    amountLabel: { fontSize: 13 },
    amountValue: { fontSize: 20, fontWeight: "800" },
    cardActions: { flexDirection: "row", borderTopWidth: 1, paddingTop: 10 },
    actionButton: { flex: 1, alignItems: "center", paddingVertical: 8 },
    editText: { fontWeight: "600", fontSize: 13 },
    deleteText: { fontWeight: "600", fontSize: 13 },
    shareAction: { backgroundColor: "rgba(74, 222, 128, 0.2)", borderRadius: 6 },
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
});
