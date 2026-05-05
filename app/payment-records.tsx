import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Alert,
    StyleSheet,
    StatusBar,
    Platform,
} from "react-native";

import DateTimePicker from "@react-native-community/datetimepicker";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import { supabase } from "../supabaseConfig";
import { useTheme } from "./context/ThemeContext";

/* ===== COMPANY LIST ===== */
const COMPANY_LIST = [
    "ALL",
    "Garware Fulflex Pvt Ltd",
    "Kohinoor Ropes Ltd",
    "Giiava India Pvt Ltd",
    "Desai Foods Pvt Ltd",
];

interface Payment {
    id: string;
    company: string;
    billno?: string;
    amount: number;
    status: string;
    date?: string;
    created_at?: string;
}

export default function PaymentRecords() {
    const { theme, toggleTheme } = useTheme();
    const isLight = theme === "light";

    const [payments, setPayments] = useState<Payment[]>([]);
    const [company, setCompany] = useState("ALL");
    const [fromDate, setFromDate] = useState<Date | null>(null);
    const [toDate, setToDate] = useState<Date | null>(null);
    const [showFromCal, setShowFromCal] = useState(false);
    const [showToCal, setShowToCal] = useState(false);
    const [search, setSearch] = useState("");

    const colors = {
        container: isLight ? "#F8FAFC" : "#0F172A",
        card: isLight ? "#FFFFFF" : "#1E293B",
        border: isLight ? "#E2E8F0" : "#334155",
        text: isLight ? "#1F2937" : "#F8FAFC",
        textSecondary: isLight ? "#6B7280" : "#94A3B8",
        accent: isLight ? "#2563EB" : "#3B82F6",
        chipBg: isLight ? "#E5E7EB" : "#1E293B",
        chipText: isLight ? "#000" : "#fff",
        pdfButton: "#16A34A",
    };

    /* ===== FETCH PAYMENTS ===== */
    useEffect(() => {
        fetchPayments();
    }, []);

    const fetchPayments = async () => {
        try {
            const { data, error } = await supabase
                .from("payments")
                .select("*")
                .order("created_at", { ascending: false });

            if (error) {
                console.error("Error fetching payments:", error);
                Alert.alert("Records Error", `Payments fetch failed:\n${error.message}\n\nCode: ${error.code || 'N/A'}`);
                setPayments([]); // Show empty state
                return;
            }

            setPayments(data || []);
        } catch (e) {
            console.error("Unexpected fetchPayments error:", e);
            Alert.alert("Connection Error", "Failed to load payment records.");
            setPayments([]);
        }
    };

    /* ===== DATE FORMAT ===== */
    const formatDate = (d: Date | null) => {
        if (!d) return "-";
        return `${String(d.getDate()).padStart(2, "0")}-${String(
            d.getMonth() + 1
        ).padStart(2, "0")}-${d.getFullYear()}`;
    };

    /* ===== FILTER ===== */
    const filteredPayments = payments.filter(p => {
        // Parse date properly - handle string format from toDateString()
        let pDate: Date;
        if (p.date) {
            // Try to parse the date string, fallback to current date if invalid
            const parsed = Date.parse(p.date);
            pDate = isNaN(parsed) ? new Date() : new Date(parsed);
        } else {
            pDate = new Date();
        }

        // Company filter
        if (company !== "ALL" && p.company !== company) return false;

        // Date filters - compare dates only (ignore time)
        if (fromDate) {
            const fromDateOnly = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
            const pDateOnly = new Date(pDate.getFullYear(), pDate.getMonth(), pDate.getDate());
            if (pDateOnly < fromDateOnly) return false;
        }
        if (toDate) {
            const toDateOnly = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
            const pDateOnly = new Date(pDate.getFullYear(), pDate.getMonth(), pDate.getDate());
            if (pDateOnly > toDateOnly) return false;
        }
        // Search filter (searches in company, billno, date, amount)
        if (search) {
            const searchLower = search.toLowerCase();
            const matchesCompany = p.company.toLowerCase().includes(searchLower);
            const matchesBillNo = p.billno?.toLowerCase().includes(searchLower);
            const matchesDate = p.date?.toLowerCase().includes(searchLower);
            const matchesAmount = String(p.amount).includes(searchLower);
            if (!matchesCompany && !matchesBillNo && !matchesDate && !matchesAmount) return false;
        }

        return true;
    });

    /* ===== PDF HTML ===== */
    const generateHTML = () => {
        let rows = "";
        let total = 0;

        filteredPayments.forEach(p => {
            total += p.amount;
            rows += `
                <tr>
                    <td>${p.date || "-"}</td>
                    <td>${p.company}</td>
                    <td>${p.billno || "-"}</td>
                    <td>${p.status}</td>
                    <td>₹ ${p.amount}</td>
                </tr>
            `;
        });

        return `
        <html>
        <body style="font-family: Arial; padding: 20px;">
            <h2 style="text-align:center;">PCM Payment Record</h2>

            <p>
                <b>Company:</b> ${company}<br/>
                <b>Period:</b> ${formatDate(fromDate)} to ${formatDate(toDate)}
            </p>

            <table border="1" cellspacing="0" cellpadding="6" width="100%">
                <tr>
                    <th>Date</th>
                    <th>Company</th>
                    <th>Bill No</th>
                    <th>Status</th>
                    <th>Amount</th>
                </tr>
                ${rows}
                <tr>
                    <td colspan="4"><b>Total</b></td>
                    <td><b>₹ ${total}</b></td>
                </tr>
            </table>
        </body>
        </html>
        `;
    };

    /* ===== PDF ===== */
    const generatePDF = async () => {
        if (filteredPayments.length === 0) {
            Alert.alert("No records", "Selected filter has no payments");
            return;
        }

        const file = await Print.printToFileAsync({
            html: generateHTML(),
        });

        await Sharing.shareAsync(file.uri);
    };

    return (
        <ScrollView style={[styles.container, { backgroundColor: colors.container }]}>
            <StatusBar barStyle={isLight ? "dark-content" : "light-content"} backgroundColor={colors.container} />

            <View style={styles.header}>
                <Text style={[styles.title, { color: colors.text }]}>
                    📂 Payment Records
                </Text>
                <TouchableOpacity onPress={toggleTheme} style={[styles.themeButton, { backgroundColor: colors.chipBg }]}>
                    <Text style={styles.themeIcon}>{isLight ? "🌙" : "☀️"}</Text>
                </TouchableOpacity>
            </View>

            {/* SEARCH BAR */}
            <View style={[styles.searchContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={styles.searchIcon}>🔍</Text>
                <TextInput
                    placeholder="Search by bill no, date, company, amount..."
                    value={search}
                    onChangeText={setSearch}
                    style={[styles.searchInput, { color: colors.text }]}
                    placeholderTextColor={colors.textSecondary}
                />
                {search.length > 0 && (
                    <TouchableOpacity onPress={() => setSearch("")}>
                        <Text style={[styles.clearText, { color: colors.textSecondary }]}>✕</Text>
                    </TouchableOpacity>
                )}
            </View>

            {/* COMPANY */}
            <Text style={[styles.label, { color: colors.textSecondary }]}>Company</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {COMPANY_LIST.map(c => (
                    <TouchableOpacity
                        key={c}
                        onPress={() => setCompany(c)}
                        style={{
                            padding: 8,
                            marginRight: 6,
                            borderRadius: 8,
                            backgroundColor: company === c ? colors.accent : colors.chipBg,
                        }}
                    >
                        <Text style={{ color: company === c ? "#fff" : colors.chipText }}>
                            {c}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            {/* DATE PICKERS */}
            <View style={{ marginTop: 10 }}>
                <TouchableOpacity
                    onPress={() => setShowFromCal(true)}
                    style={[styles.dateButton, { backgroundColor: colors.chipBg }]}
                >
                    <Text style={{ color: colors.text }}>From: {formatDate(fromDate)}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={() => setShowToCal(true)}
                    style={[styles.dateButton, { backgroundColor: colors.chipBg, marginTop: 6 }]}
                >
                    <Text style={{ color: colors.text }}>To: {formatDate(toDate)}</Text>
                </TouchableOpacity>
            </View>

            {showFromCal && (
                <DateTimePicker
                    value={fromDate || new Date()}
                    mode="date"
                    onChange={(_e, d) => {
                        setShowFromCal(false);
                        if (d) setFromDate(d);
                    }}
                />
            )}

            {showToCal && (
                <DateTimePicker
                    value={toDate || new Date()}
                    mode="date"
                    onChange={(_e, d) => {
                        setShowToCal(false);
                        if (d) setToDate(d);
                    }}
                />
            )}

            {/* PDF BUTTON */}
            <TouchableOpacity
                onPress={generatePDF}
                style={[styles.pdfButton, { backgroundColor: colors.pdfButton }]}
            >
                <Text style={{ color: "#fff", textAlign: "center", fontWeight: "800" }}>
                    ⬇️ Download / Share PDF
                </Text>
            </TouchableOpacity>

            {/* PREVIEW */}
            <Text style={[styles.recordCount, { color: colors.text }]}>
                Records ({filteredPayments.length})
            </Text>

            {filteredPayments.map((p) => (
                <View
                    key={p.id}
                    style={[styles.paymentCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                    <Text style={[styles.cardDate, { color: colors.textSecondary }]}>{p.date}</Text>
                    <Text style={[styles.cardCompany, { color: colors.text }]}>{p.company}</Text>
                    <Text style={[styles.cardAmount, { color: p.status === "pending" ? "#F87171" : "#4ADE80" }]}>
                        ₹ {p.amount} • {p.status}
                    </Text>
                </View>
            ))}

            <View style={styles.bottomSpacing} />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
        paddingTop: Platform.OS === "android" ? 40 : 50,
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 16,
    },
    title: {
        fontSize: 22,
        fontWeight: "900",
    },
    themeButton: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
    },
    themeIcon: {
        fontSize: 18,
    },
    searchContainer: {
        flexDirection: "row",
        alignItems: "center",
        borderRadius: 12,
        paddingHorizontal: 14,
        marginBottom: 16,
        borderWidth: 1,
    },
    searchIcon: {
        fontSize: 16,
        marginRight: 10,
    },
    searchInput: {
        flex: 1,
        paddingVertical: 12,
        fontSize: 16,
    },
    clearText: {
        fontSize: 18,
        padding: 4,
    },
    label: {
        fontWeight: "700",
        marginBottom: 8,
    },
    dateButton: {
        padding: 12,
        borderRadius: 8,
    },
    pdfButton: {
        padding: 14,
        borderRadius: 10,
        marginTop: 14,
    },
    recordCount: {
        fontWeight: "800",
        marginTop: 14,
        marginBottom: 8,
    },
    paymentCard: {
        padding: 14,
        borderRadius: 10,
        marginTop: 8,
        borderWidth: 1,
    },
    cardDate: {
        fontSize: 12,
    },
    cardCompany: {
        fontWeight: "800",
        fontSize: 16,
        marginVertical: 4,
    },
    cardAmount: {
        fontWeight: "600",
        fontSize: 14,
    },
    bottomSpacing: {
        height: 40,
    },
});
