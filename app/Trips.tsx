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
import { getCurrentTimestamp, supabase } from "../supabaseConfig";
import { useTheme } from "./context/ThemeContext";

interface Trip {
    id: string;
    billno?: string;
    from: string;
    to: string;
    vehicleno?: string;
    contno?: string;
    rate: number;
    advance: number;
    othercharges: number;
    holdcharges: number;
    parkingcharges: number;
    emptyservicecharges: number;
    total: number;
    date?: string;
    company?: string;
    created_at?: string;
    _synced?: boolean;
}

const TRIPS_OFFLINE_QUEUE_KEY = 'trips_offline_queue';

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

export default function Trips() {
    const { theme } = useTheme();
    const isLight = theme === "light";

    const [showForm, setShowForm] = useState(false);
    const [showDate, setShowDate] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [isOnline, setIsOnline] = useState(true);
    const [syncing, setSyncing] = useState(false);

    const [billno, setBillno] = useState("");
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [vehicleno, setVehicleno] = useState("");
    const [contno, setContno] = useState("");
    const [rate, setRate] = useState("");
    const [advance, setAdvance] = useState("");
    const [othercharges, setOthercharges] = useState("");
    const [holdcharges, setHoldcharges] = useState("");
    const [parkingcharges, setParkingcharges] = useState("");
    const [emptyservicecharges, setEmptyservicecharges] = useState("");
    const [company, setCompany] = useState("");
    const [tripDate, setTripDate] = useState(new Date());

    const [companies, setCompanies] = useState<string[]>(DEFAULT_COMPANIES);
    const [showFromOptions, setShowFromOptions] = useState(false);
    const [showToOptions, setShowToOptions] = useState(false);

    const FROM_LOCATIONS = [
        "Nhava Sheva",
        "Mumbai",
        "Pune",
        "Delhi",
        "Bangalore",
        "Chennai",
        "Kolkata",
        "Ahmedabad",
        "Hyderabad",
        "Jaipur",
        "Surat",
        "Nagpur",
        "Indore",
        "Thane",
        "Bhopal",
        "Visakhapatnam",
        "Vadodara",
        "Ghaziabad",
        "Ludhiana",
        "Agra"
    ];

    const [trips, setTrips] = useState<Trip[]>([]);
    const [latestTrip, setLatestTrip] = useState<Trip | null>(null);
    const [search, setSearch] = useState("");
    const [shareModalVisible, setShareModalVisible] = useState(false);
    const [shareItem, setShareItem] = useState<Trip | null>(null);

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
            if (online) { syncOfflineTrips(); }
        });
        return unsub;
    }, []);

    const saveTripToOfflineQueue = async (operation: { type: 'insert' | 'update' | 'delete'; data?: any; id?: string }) => {
        try {
            const existingQueue = await AsyncStorage.getItem(TRIPS_OFFLINE_QUEUE_KEY);
            const queue = existingQueue ? JSON.parse(existingQueue) : [];
            queue.push({ ...operation, timestamp: Date.now() });
            await AsyncStorage.setItem(TRIPS_OFFLINE_QUEUE_KEY, JSON.stringify(queue));
        } catch (e) { console.error('Error saving trip to offline queue:', e); }
    };

    const syncOfflineTrips = async () => {
        try {
            const queueData = await AsyncStorage.getItem(TRIPS_OFFLINE_QUEUE_KEY);
            if (!queueData) return;
            const queue = JSON.parse(queueData);
            if (queue.length === 0) return;
            setSyncing(true);
            for (const operation of queue) {
                try {
                    if (operation.type === 'insert') {
                        const { error } = await supabase.from("trips").insert([operation.data]);
                        if (error) throw error;
                    } else if (operation.type === 'update') {
                        const { error } = await supabase.from("trips").update(operation.data).eq("id", operation.id);
                        if (error) throw error;
                    } else if (operation.type === 'delete') {
                        const { error } = await supabase.from("trips").delete().eq("id", operation.id);
                        if (error) throw error;
                    }
                } catch (e) { console.error('Error syncing trip operation:', e); }
            }
            await AsyncStorage.removeItem(TRIPS_OFFLINE_QUEUE_KEY);
            fetchTrips();
        } catch (e) { console.error('Error syncing trip offline data:', e); }
        finally { setSyncing(false); }
    };

    useEffect(() => { 
        fetchTrips(); 
        fetchCompanies(); 
    }, []);

    const fetchTrips = async () => {
        const { data, error } = await supabase.from("trips").select("*").order("created_at", { ascending: false });
        if (error) { 
            console.error("Error fetching trips:", error); 
            return; 
        }
        setTrips(data || []);
        setLatestTrip(data?.[0] || null);
    };

    const fetchCompanies = async () => {
        const { data, error } = await supabase.from("companies").select("name").order("name");
        if (error) { 
            console.error("Error fetching companies:", error); 
            return; 
        }
        const companyNames = (data || []).map((c: any) => c.name);
        const allCompanies = [...new Set([...DEFAULT_COMPANIES, ...companyNames])];
        setCompanies(allCompanies);
    };

    const resetForm = () => {
        setBillno("");
        setFrom("");
        setTo("");
        setVehicleno("");
        setContno("");
        setRate("");
        setAdvance("");
        setOthercharges("");
        setHoldcharges("");
        setParkingcharges("");
        setEmptyservicecharges("");
        setCompany("");
        setTripDate(new Date());
        setEditingId(null);
        setShowForm(false);
    };

    const handleDateChange = (event: any, selectedDate?: Date) => {
        setShowDate(Platform.OS === "ios");
        if (selectedDate) {
            setTripDate(selectedDate);
        }
    };

    const handleSave = async () => {
        if (!billno || !from || !to) {
            Alert.alert("Error", "Bill No, From & To are required");
            return;
        }

        const rateNum = Number(rate) || 0;
        const advanceNum = Number(advance) || 0;
        const otherNum = Number(othercharges) || 0;
        const holdNum = Number(holdcharges) || 0;
        const parkingNum = Number(parkingcharges) || 0;
        const emptyNum = Number(emptyservicecharges) || 0;
        const total = rateNum - advanceNum + otherNum + holdNum + parkingNum + emptyNum;

        const payload = {
            billno,
            from,
            to,
            vehicleno,
            contno,
            company,
            rate: rateNum,
            advance: advanceNum,
            othercharges: otherNum,
            holdcharges: holdNum,
            parkingcharges: parkingNum,
            emptyservicecharges: emptyNum,
            total,
            date: tripDate.toDateString(),
            created_at: getCurrentTimestamp(),
        };

        animateFormOut();

        if (editingId) {
            setTrips(prev => prev.map(t => t.id === editingId ? { ...t, ...payload, _synced: isOnline } : t) as Trip[]);
        } else {
            const tempId = `temp_${Date.now()}`;
            setTrips(prev => [{ ...payload, id: tempId, _synced: false } as Trip, ...prev]);
        }

        try {
            if (editingId) {
                if (isOnline) {
                    const result = await supabase.from("trips").update(payload).eq("id", editingId);
                    if (result.error) throw result.error;
                    setTrips(prev => prev.map(t => t.id === editingId ? { ...t, ...payload, _synced: true } : t));
                } else { 
                    await saveTripToOfflineQueue({ type: 'update', data: payload, id: editingId }); 
                }
            } else {
                if (isOnline) {
                    const { data, error } = await supabase.from("trips").insert([payload]).select().single();
                    if (error) throw error;
                    setTrips(prev => prev.map(t => t.id.startsWith('temp_') ? { ...data, _synced: true } : t));
                } else { 
                    await saveTripToOfflineQueue({ type: 'insert', data: payload }); 
                }
            }
            fetchTrips();
        } catch (error: any) {
            if (editingId) { 
                setTrips(prev => prev.filter(t => t.id !== editingId)); 
            } else { 
                setTrips(prev => prev.filter(t => !t.id?.startsWith('temp_'))); 
            }
            Alert.alert("Error", error.message || "Failed to save trip");
        }
    };

    const handleEdit = (t: Trip) => {
        setBillno(t.billno || "");
        setFrom(t.from);
        setTo(t.to);
        setVehicleno(t.vehicleno || "");
        setContno(t.contno || "");
        setCompany(t.company || "");
        setRate(String(t.rate || ""));
        setAdvance(String(t.advance || ""));
        setOthercharges(String(t.othercharges || ""));
        setHoldcharges(String(t.holdcharges || ""));
        setParkingcharges(String(t.parkingcharges || ""));
        setEmptyservicecharges(String(t.emptyservicecharges || ""));
        if (t.date) {
            setTripDate(new Date(t.date));
        }
        setEditingId(t.id);
        animateFormIn();
    };

    const deleteTrip = (id: string) => {
        Alert.alert("Delete", "Confirm delete?", [
            { text: "Cancel" },
            {
                text: "Delete",
                style: "destructive",
                onPress: async () => {
                    const deletedTrip = trips.find(t => t.id === id);
                    setTrips(prev => prev.filter((t) => t.id !== id));
                    try {
                        if (isOnline) {
                            const { error } = await supabase.from("trips").delete().eq("id", id);
                            if (error) throw error;
                        } else { 
                            await saveTripToOfflineQueue({ type: 'delete', id }); 
                        }
                    } catch (error: any) {
                        if (deletedTrip) { 
                            setTrips(prev => [deletedTrip, ...prev]); 
                        }
                        Alert.alert("Error", error.message || "Failed to delete");
                    }
                },
            },
        ]);
    };

    const shareTrip = (t: Trip) => {
        setShareItem(t);
        setShareModalVisible(true);
    };

    const shareTripWhatsApp = () => {
        if (!shareItem) return;
        const msg = `Trip Details\n\nBill No: ${shareItem.billno || "-"}\nCompany: ${shareItem.company || "-"}\nFrom: ${shareItem.from}\nTo: ${shareItem.to}\nVehicle: ${shareItem.vehicleno || "-"}\nContainer: ${shareItem.contno || "-"}\nRate: Rs${shareItem.rate}\nAdvance: Rs${shareItem.advance}\nOther Charges: Rs${shareItem.othercharges}\nTotal: Rs${shareItem.total}\nDate: ${shareItem.date}`;
        Linking.openURL(`whatsapp://send?text=${encodeURIComponent(msg)}`);
        setShareModalVisible(false);
    };

    const shareTripEmail = () => {
        if (!shareItem) return;
        const subject = encodeURIComponent(`Trip Details - ${shareItem.billno}`);
        const body = `Dear Sir/Madam,\n\nPlease find the trip details below:\n\nBill No: ${shareItem.billno || "-"}\nCompany: ${shareItem.company || "-"}\nFrom: ${shareItem.from}\nTo: ${shareItem.to}\nVehicle: ${shareItem.vehicleno || "-"}\nContainer: ${shareItem.contno || "-"}\nRate: Rs${shareItem.rate}\nAdvance: Rs${shareItem.advance}\nOther Charges: Rs${shareItem.othercharges}\nTotal: Rs${shareItem.total}\nDate: ${shareItem.date}\n\nRegards,\nPandurang Transport`;
        Linking.openURL(`mailto:?subject=${subject}&body=${encodeURIComponent(body)}`);
        setShareModalVisible(false);
    };

    const filteredTrips = trips.filter(t => {
        if (!search) return true;
        const searchLower = search.toLowerCase();
        return (t.billno || "").toLowerCase().includes(searchLower) ||
            t.from.toLowerCase().includes(searchLower) ||
            t.to.toLowerCase().includes(searchLower) ||
            (t.company || "").toLowerCase().includes(searchLower);
    });

    const totalEarnings = trips.reduce((s, t) => s + (t.total || 0), 0);

    return (
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
            <ScrollView style={[styles.container, { backgroundColor: colors.container }]} keyboardShouldPersistTaps="handled">
                {!isOnline && (
                    <View style={styles.offlineBanner}>
                        <Text style={styles.offlineText}>{"📴 Offline Mode - Will sync when online"}</Text>
                    </View>
                )}
                {syncing && (
                    <View style={styles.syncingBanner}>
                        <Text style={styles.syncingText}>{"🔄 Syncing offline trips..."}</Text>
                    </View>
                )}
                <View style={styles.header}>
                    <Text style={[styles.headerTitle, { color: colors.text }]}>{"🚛 Trips"}</Text>
                </View>

                {latestTrip && (
                    <View style={[styles.latestTripCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                        <View style={styles.latestBadge}>
                            <Text style={styles.latestText}>{"🆕 Latest Trip"}</Text>
                        </View>
                        <Text style={[styles.latestDate, { color: colors.textSecondary }]}>
                            {latestTrip.date}
                        </Text>
                        <Text style={[styles.latestRoute, { color: colors.text }]}>
                            {"📍 " + latestTrip.from + " ➝ " + latestTrip.to}
                        </Text>
                        <View style={styles.latestAmountRow}>
                            <Text style={[styles.latestAmount, { color: colors.text }]}>
                                {"💰 Rs " + (latestTrip.total?.toLocaleString() || "0")}
                            </Text>
                        </View>
                    </View>
                )}

                <View style={[styles.searchContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Text style={styles.searchIcon}>{"🔍"}</Text>
                    <TextInput 
                        placeholder="Search by bill no, from, to, company..." 
                        value={search} 
                        onChangeText={setSearch} 
                        style={[styles.searchInput, { color: colors.text }]} 
                        placeholderTextColor={colors.textSecondary} 
                    />
                </View>

                <View style={styles.totalsContainer}>
                    <View style={[styles.totalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                        <View style={styles.totalIconCircle}>
                            <Text style={styles.totalIcon}>{"🚛"}</Text>
                        </View>
                        <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>{"Total Trips"}</Text>
                        <Text style={[styles.totalValue, { color: colors.accent }]}>{trips.length}</Text>
                    </View>
                    <View style={[styles.totalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                        <View style={styles.earningsIconCircle}>
                            <Text style={styles.earningsIcon}>{"💵"}</Text>
                        </View>
                        <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>{"Total Earnings"}</Text>
                        <Text style={[styles.totalValue, { color: colors.success }]}>{"₹ " + totalEarnings.toLocaleString()}</Text>
                    </View>
                </View>

                {!showForm ? (
                    <TouchableOpacity onPress={animateFormIn} style={styles.addButton}>
                        <LinearGradient colors={["#3B82F6", "#1D4ED8"]} style={styles.addButtonGradient}>
                            <Text style={styles.addButtonText}>{"➕ Add New Trip"}</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                ) : (
                    <Animated.View style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.border, transform: [{ translateY: formSlide }], opacity: fadeAnim }]}>
                        <View style={styles.formHeader}>
                            <Text style={[styles.formTitle, { color: colors.text }]}>
                                {editingId ? "✏️ Edit Trip" : "➕ Add Trip"}
                            </Text>
                            <TouchableOpacity onPress={animateFormOut}>
                                <Text style={[styles.cancelText, { color: colors.textSecondary }]}>{"✕"}</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{"📄 Bill Number *"}</Text>
                            <TextInput 
                                placeholder="Enter bill number" 
                                value={billno} 
                                onChangeText={setBillno} 
                                style={[styles.textInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]} 
                                placeholderTextColor={colors.textSecondary} 
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{"📍 From *"}</Text>
                            <TextInput
                                placeholder="From"
                                value={from}
                                onChangeText={(t) => {
                                    setFrom(t);
                                    setShowFromOptions(true);
                                }}
                                onFocus={() => setShowFromOptions(true)}
                                style={[styles.textInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                                placeholderTextColor={colors.textSecondary}
                            />
                            {showFromOptions && (
                                <View style={[styles.optionsDropdown, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                                    {FROM_LOCATIONS.filter(loc => loc.toLowerCase().includes(from.toLowerCase())).map(loc => (
                                        <TouchableOpacity key={loc} onPress={() => { setFrom(loc); setShowFromOptions(false); }} style={styles.optionItem}>
                                            <Text style={[styles.optionText, { color: colors.text }]}>{loc}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            )}
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{"📍 To *"}</Text>
                            <TextInput
                                placeholder="To"
                                value={to}
                                onChangeText={(t) => {
                                    setTo(t);
                                    setShowToOptions(true);
                                }}
                                onFocus={() => setShowToOptions(true)}
                                style={[styles.textInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                                placeholderTextColor={colors.textSecondary}
                            />
                            {showToOptions && (
                                <View style={[styles.optionsDropdown, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                                    {companies.filter(c => c.toLowerCase().includes(to.toLowerCase())).map(c => (
                                        <TouchableOpacity key={c} onPress={() => { setTo(c); setShowToOptions(false); }} style={styles.optionItem}>
                                            <Text style={[styles.optionText, { color: colors.text }]}>{c}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            )}
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{"🚗 Vehicle No"}</Text>
                            <TextInput 
                                placeholder="Vehicle number" 
                                value={vehicleno} 
                                onChangeText={setVehicleno} 
                                style={[styles.textInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]} 
                                placeholderTextColor={colors.textSecondary} 
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{"📦 Container No"}</Text>
                            <TextInput 
                                placeholder="Container number" 
                                value={contno} 
                                onChangeText={setContno} 
                                style={[styles.textInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]} 
                                placeholderTextColor={colors.textSecondary} 
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <TouchableOpacity onPress={() => setShowDate(true)} style={[styles.textInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }]}>
                                <Text style={{ color: colors.text, fontSize: 16 }}>
                                    {"📅 Date: " + tripDate.toDateString()}
                                </Text>
                            </TouchableOpacity>
                            {showDate && (
                                <DateTimePicker
                                    value={tripDate}
                                    mode="date"
                                    display={Platform.OS === "android" ? "calendar" : "spinner"}
                                    onChange={handleDateChange}
                                />
                            )}
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{"💰 Rate (₹)"}</Text>
                            <TextInput 
                                placeholder="Rate" 
                                keyboardType="numeric" 
                                value={rate} 
                                onChangeText={setRate} 
                                style={[styles.textInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]} 
                                placeholderTextColor={colors.textSecondary} 
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{"💵 Advance (₹)"}</Text>
                            <TextInput 
                                placeholder="Advance" 
                                keyboardType="numeric" 
                                value={advance} 
                                onChangeText={setAdvance} 
                                style={[styles.textInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]} 
                                placeholderTextColor={colors.textSecondary} 
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{"📊 Other Charges (₹)"}</Text>
                            <TextInput 
                                placeholder="Other charges" 
                                keyboardType="numeric" 
                                value={othercharges} 
                                onChangeText={setOthercharges} 
                                style={[styles.textInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]} 
                                placeholderTextColor={colors.textSecondary} 
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{"⏳ Hold Charges (₹)"}</Text>
                            <TextInput 
                                placeholder="Hold charges" 
                                keyboardType="numeric" 
                                value={holdcharges} 
                                onChangeText={setHoldcharges} 
                                style={[styles.textInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]} 
                                placeholderTextColor={colors.textSecondary} 
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{"🅿️ Parking Charges (₹)"}</Text>
                            <TextInput 
                                placeholder="Parking charges" 
                                keyboardType="numeric" 
                                value={parkingcharges} 
                                onChangeText={setParkingcharges} 
                                style={[styles.textInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]} 
                                placeholderTextColor={colors.textSecondary} 
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{"📭 Empty Service Charges (₹)"}</Text>
                            <TextInput 
                                placeholder="Empty service charges" 
                                keyboardType="numeric" 
                                value={emptyservicecharges} 
                                onChangeText={setEmptyservicecharges} 
                                style={[styles.textInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]} 
                                placeholderTextColor={colors.textSecondary} 
                            />
                        </View>

                        <TouchableOpacity onPress={handleSave} style={styles.submitButton}>
                            <LinearGradient colors={["#16A34A", "#15803D"]} style={styles.submitButtonGradient}>
                                <Text style={styles.submitText}>{editingId ? "✅ Update Trip" : "💾 Save Trip"}</Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    </Animated.View>
                )}

                {filteredTrips.map(t => (
                    <View key={t.id} style={[styles.tripCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                        <View style={styles.cardHeader}>
                            <View style={styles.billBadge}>
                                <Text style={styles.billText}>{"📄 " + t.billno}</Text>
                            </View>
                            <Text style={[styles.cardDate, { color: colors.textSecondary }]}>{"📅 " + t.date}</Text>
                        </View>
                        <Text style={[styles.routeText, { color: colors.text }]}>
                            {"📍 " + t.from + " ➝ " + t.to}
                        </Text>
                        {t.company && (
                            <Text style={[styles.companyText, { color: colors.textSecondary }]}>
                                {"🏭 " + t.company}
                            </Text>
                        )}
                        {t.vehicleno && (
                            <Text style={[styles.vehicleText, { color: colors.textSecondary }]}>
                                {"🚗 " + t.vehicleno + " | 📦 " + (t.contno || "-")}
                            </Text>
                        )}
                        <View style={[styles.amountRow, { backgroundColor: isLight ? "#F8FAFC" : "#0F172A" }]}>
                            <View style={styles.amountDetails}>
                                <Text style={[styles.amountLabel, { color: colors.textSecondary }]}>{"💰 Rate: ₹" + t.rate}</Text>
                                <Text style={[styles.amountLabel, { color: colors.textSecondary }]}>{"💵 Advance: ₹" + t.advance}</Text>
                                <Text style={[styles.amountLabel, { color: colors.textSecondary }]}>{"📊 Other: ₹" + t.othercharges}</Text>
                                <Text style={[styles.amountLabel, { color: colors.textSecondary }]}>{"⏳ Hold: ₹" + (t.holdcharges || 0)}</Text>
                                <Text style={[styles.amountLabel, { color: colors.textSecondary }]}>{"🅿️ Parking: ₹" + (t.parkingcharges || 0)}</Text>
                                <Text style={[styles.amountLabel, { color: colors.textSecondary }]}>{"📭 Empty: ₹" + (t.emptyservicecharges || 0)}</Text>
                            </View>
                        </View>
                        <View style={[styles.totalRow, { backgroundColor: isLight ? "#DCFCE7" : "#14532D" }]}>
                            <Text style={[styles.totalRowLabel, { color: isLight ? "#166534" : "#4ADE80" }]}>{"✅ Total"}</Text>
                            <Text style={[styles.totalRowAmount, { color: isLight ? "#166534" : "#4ADE80" }]}>
                                {"₹ " + (t.total?.toLocaleString() || "0")}
                            </Text>
                        </View>
                        <View style={[styles.cardActions, { borderTopColor: colors.border }]}>
                            <TouchableOpacity style={styles.actionButton} onPress={() => handleEdit(t)}>
                                <Text style={[styles.editText, { color: "#60A5FA" }]}>{"✏️ Edit"}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.actionButton} onPress={() => deleteTrip(t.id)}>
                                <Text style={[styles.deleteText, { color: colors.danger }]}>{"🗑 Delete"}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.actionButton, styles.shareAction]} onPress={() => shareTrip(t)}>
                                <Text style={[styles.shareText, { color: colors.success }]}>{"📤 Share"}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                ))}

                <Modal visible={shareModalVisible} transparent animationType="fade">
                    <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
                        <View style={[styles.shareModalContent, { backgroundColor: colors.card, borderColor: colors.border }]}>
                            <Text style={[styles.shareModalTitle, { color: colors.text }]}>{"Share Trip"}</Text>
                            <TouchableOpacity onPress={shareTripWhatsApp} style={styles.whatsappButton}>
                                <Text style={styles.whatsappText}>{"Share on WhatsApp"}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={shareTripEmail} style={styles.emailButton}>
                                <Text style={styles.emailText}>{"Share via Email"}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => setShareModalVisible(false)} style={[styles.cancelShareButton, { backgroundColor: isLight ? "#F3F4F6" : "#334155" }]}>
                                <Text style={[styles.cancelShareText, { color: colors.textSecondary }]}>{"Cancel"}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Modal>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { 
        flex: 1, 
        padding: 16 
    },
    offlineBanner: { 
        backgroundColor: "#FACC15", 
        padding: 10, 
        borderRadius: 10, 
        marginBottom: 12 
    },
    offlineText: { 
        textAlign: "center", 
        fontWeight: "600", 
        color: "#000" 
    },
    syncingBanner: { 
        backgroundColor: "#3B82F6", 
        padding: 10, 
        borderRadius: 10, 
        marginBottom: 12 
    },
    syncingText: { 
        textAlign: "center", 
        color: "#fff", 
        fontWeight: "600" 
    },
    header: { 
        marginBottom: 16 
    },
    headerTitle: { 
        fontSize: 26, 
        fontWeight: "800" 
    },
    latestTripCard: { 
        padding: 16, 
        borderRadius: 16, 
        marginBottom: 16, 
        borderWidth: 1 
    },
    latestBadge: { 
        alignSelf: "flex-start", 
        paddingHorizontal: 10, 
        paddingVertical: 4, 
        borderRadius: 6, 
        marginBottom: 8, 
        backgroundColor: "rgba(59, 130, 246, 0.3)" 
    },
    latestText: { 
        color: "#60A5FA", 
        fontWeight: "700", 
        fontSize: 12 
    },
    latestDate: { 
        fontSize: 13, 
        marginBottom: 4 
    },
    latestRoute: { 
        fontSize: 18, 
        fontWeight: "800", 
        marginBottom: 8 
    },
    latestAmountRow: { 
        flexDirection: "row", 
        justifyContent: "space-between", 
        alignItems: "center" 
    },
    latestAmount: { 
        fontSize: 22, 
        fontWeight: "800" 
    },
    searchContainer: { 
        flexDirection: "row", 
        alignItems: "center", 
        borderRadius: 12, 
        paddingHorizontal: 14, 
        marginBottom: 16, 
        borderWidth: 1 
    },
    searchIcon: { 
        fontSize: 16, 
        marginRight: 10 
    },
    searchInput: { 
        flex: 1, 
        paddingVertical: 12, 
        fontSize: 16 
    },
    totalsContainer: { 
        flexDirection: "row", 
        gap: 12, 
        marginBottom: 16 
    },
    totalCard: { 
        flex: 1, 
        borderRadius: 14, 
        padding: 14, 
        alignItems: "center", 
        borderWidth: 1 
    },
    totalIconCircle: { 
        width: 40, 
        height: 40, 
        borderRadius: 20, 
        backgroundColor: "rgba(59, 130, 246, 0.2)", 
        justifyContent: "center", 
        alignItems: "center", 
        marginBottom: 8 
    },
    totalIcon: { 
        fontSize: 18 
    },
    earningsIconCircle: { 
        width: 40, 
        height: 40, 
        borderRadius: 20, 
        backgroundColor: "rgba(74, 222, 128, 0.2)", 
        justifyContent: "center", 
        alignItems: "center", 
        marginBottom: 8 
    },
    earningsIcon: { 
        fontSize: 18 
    },
    totalLabel: { 
        fontSize: 13, 
        marginBottom: 4 
    },
    totalValue: { 
        fontSize: 18, 
        fontWeight: "800" 
    },
    addButton: { 
        marginBottom: 16, 
        borderRadius: 14, 
        overflow: "hidden" 
    },
    addButtonGradient: { 
        padding: 16, 
        alignItems: "center" 
    },
    addButtonText: { 
        color: "#fff", 
        textAlign: "center", 
        fontWeight: "700", 
        fontSize: 16 
    },
    formCard: { 
        borderRadius: 16, 
        padding: 20, 
        marginBottom: 16, 
        borderWidth: 1 
    },
    formHeader: { 
        flexDirection: "row", 
        justifyContent: "space-between", 
        alignItems: "center", 
        marginBottom: 20 
    },
    formTitle: { 
        fontSize: 20, 
        fontWeight: "700" 
    },
    cancelText: { 
        fontSize: 20, 
        padding: 4 
    },
    inputGroup: { 
        marginBottom: 16 
    },
    inputLabel: { 
        fontSize: 14, 
        fontWeight: "600", 
        marginBottom: 8 
    },
    textInput: { 
        borderWidth: 1, 
        borderRadius: 10, 
        padding: 14, 
        fontSize: 16 
    },
    submitButton: { 
        borderRadius: 12, 
        overflow: "hidden" 
    },
    submitButtonGradient: { 
        padding: 16, 
        alignItems: "center" 
    },
    submitText: { 
        color: "#fff", 
        fontWeight: "700", 
        fontSize: 16 
    },
    tripCard: { 
        borderRadius: 16, 
        padding: 16, 
        marginBottom: 12, 
        borderWidth: 1 
    },
    cardHeader: { 
        flexDirection: "row", 
        justifyContent: "space-between", 
        alignItems: "center", 
        marginBottom: 10 
    },
    billBadge: { 
        backgroundColor: "rgba(59, 130, 246, 0.2)", 
        paddingHorizontal: 12, 
        paddingVertical: 6, 
        borderRadius: 8 
    },
    billText: { 
        fontWeight: "800", 
        color: "#60A5FA", 
        fontSize: 14 
    },
    cardDate: { 
        fontSize: 12 
    },
    routeText: { 
        fontSize: 18, 
        fontWeight: "800", 
        marginBottom: 8 
    },
    companyText: { 
        fontSize: 13, 
        marginBottom: 4 
    },
    vehicleText: { 
        fontSize: 12, 
        marginBottom: 10 
    },
    amountRow: { 
        flexDirection: "row", 
        justifyContent: "space-between", 
        alignItems: "center", 
        padding: 12, 
        borderRadius: 10, 
        marginBottom: 10 
    },
    amountDetails: { 
        flex: 1 
    },
    amountLabel: { 
        fontSize: 12 
    },
    totalRow: { 
        flexDirection: "row", 
        justifyContent: "space-between", 
        alignItems: "center", 
        padding: 12, 
        borderRadius: 10, 
        marginBottom: 10 
    },
    totalRowLabel: { 
        fontSize: 16, 
        fontWeight: "700" 
    },
    totalRowAmount: { 
        fontSize: 20, 
        fontWeight: "800" 
    },
    totalSection: { 
        alignItems: "flex-end" 
    },
    totalLabelSmall: { 
        fontSize: 12, 
        fontWeight: "600", 
        marginBottom: 4 
    },
    totalAmount: { 
        fontSize: 20, 
        fontWeight: "800" 
    },
    cardActions: { 
        flexDirection: "row", 
        borderTopWidth: 1, 
        paddingTop: 10 
    },
    actionButton: { 
        flex: 1, 
        alignItems: "center", 
        paddingVertical: 8 
    },
    editText: { 
        fontWeight: "600", 
        fontSize: 13 
    },
    deleteText: { 
        fontWeight: "600", 
        fontSize: 13 
    },
    shareText: { 
        fontWeight: "600", 
        fontSize: 13 
    },
    shareAction: { 
        backgroundColor: "rgba(74, 222, 128, 0.2)", 
        borderRadius: 6 
    },
    modalOverlay: { 
        flex: 1, 
        justifyContent: "center", 
        alignItems: "center", 
        padding: 20 
    },
    shareModalContent: { 
        padding: 24, 
        borderRadius: 16, 
        width: "85%", 
        alignItems: "center", 
        borderWidth: 1 
    },
    shareModalTitle: { 
        fontSize: 20, 
        fontWeight: "700", 
        marginBottom: 20 
    },
    whatsappButton: { 
        backgroundColor: "#25D366", 
        padding: 14, 
        borderRadius: 10, 
        width: "100%", 
        alignItems: "center", 
        marginBottom: 10 
    },
    whatsappText: { 
        color: "#fff", 
        fontWeight: "600", 
        fontSize: 16 
    },
    emailButton: { 
        backgroundColor: "#EA4335", 
        padding: 14, 
        borderRadius: 10, 
        width: "100%", 
        alignItems: "center", 
        marginBottom: 10 
    },
    emailText: { 
        color: "#fff", 
        fontWeight: "600", 
        fontSize: 16 
    },
    cancelShareButton: { 
        padding: 12, 
        borderRadius: 8, 
        width: "100%", 
        alignItems: "center", 
        marginTop: 8 
    },
    cancelShareText: { 
        fontWeight: "600" 
    },
    optionsDropdown: {
        position: "absolute",
        top: 50,
        left: 0,
        right: 0,
        borderWidth: 1,
        borderRadius: 8,
        maxHeight: 200,
        zIndex: 1000
    },
    optionItem: {
        padding: 12,
        borderBottomWidth: 1
    },
    optionText: {
        fontSize: 14
    },
});
