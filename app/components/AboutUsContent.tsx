import { useState, useEffect } from "react";
import {
    View,
    Text,
    ScrollView,
    ImageBackground,
    ActivityIndicator,
    StyleSheet,
    RefreshControl,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "../context/ThemeContext";
// import AdBanner from "./AdBanner";

interface AboutUsData {
    companyName?: string;
    tagline?: string;
    description?: string;
    totalTrucks?: number;
    services?: string[];
    fleetInfo?: string;
}

export default function AboutUsContent() {
    const { theme } = useTheme();
    const isLight = theme === "light";

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [data] = useState<AboutUsData>({
        companyName: "Pandurang Transport",
        tagline: "Reliable • Safe • On Time",
        description:
            "We are a reliable transport service provider, committed to delivering goods safely and on time. With years of experience in the transport industry, we focus on trust, punctuality, and customer satisfaction.",
        totalTrucks: 6,
        services: [
            "Goods transportation",
            "On-time pickup and delivery",
            "Safe handling of materials",
            "Flexible transport solutions",
        ],
        fleetInfo:
            "• Well-maintained and regularly serviced\n• Suitable for long-distance and local transport\n• Experienced drivers for safe deliveries",
    });

    const colors = {
        container: isLight ? "#F8FAFC" : "#0F172A",
        card: isLight ? "#FFFFFF" : "#1E293B",
        border: isLight ? "#E2E8F0" : "#334155",
        cardHeader: isLight ? "#F1F5F9" : "#020617",
        text: isLight ? "#1F2937" : "#F8FAFC",
        textSecondary: isLight ? "#6B7280" : "#94A3B8",
        accent: "#38BDF8",
        heroOverlay: "rgba(2, 6, 23, 0.8)",
    };

    const fetchAboutData = async () => {
        try {
            console.log("📱 About Us page loaded with static content");
        } catch (error) {
            console.error("Error fetching about data:", error);
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchAboutData();
        setRefreshing(false);
    };

    useEffect(() => {
        fetchAboutData();
    }, []);

    if (loading) {
        return (
            <View style={[styles.loadingContainer, { backgroundColor: colors.container }]}>
                <ActivityIndicator size="large" color={colors.accent} />
            </View>
        );
    }

    return (
        <ScrollView
            style={[styles.container, { backgroundColor: colors.container }]}
            refreshControl={
                <RefreshControl
                    refreshing={refreshing}
                    onRefresh={onRefresh}
                    tintColor={colors.accent}
                />
            }
        >
            {/* HERO LOGO SECTION */}
            <ImageBackground
                source={require("../../assets/images/icon.png")}
                resizeMode="cover"
                style={styles.heroContainer}
            >
                <LinearGradient
                    colors={[colors.heroOverlay, "rgba(2, 6, 23, 0.95)"]}
                    style={styles.heroOverlay}
                >
                    <Text style={styles.heroTitle}>About {data.companyName}</Text>
                    <Text style={styles.heroSubtitle}>{data.tagline}</Text>
                </LinearGradient>
            </ImageBackground>

            {/* CONTENT */}
            <View style={styles.contentContainer}>
                {/* Company Description */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Who We Are</Text>
                    <Text style={[styles.descriptionText, { color: colors.textSecondary }]}>{data.description}</Text>
                </View>

                {/* Fleet Info */}
                <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <View style={[styles.cardHeader, { backgroundColor: colors.cardHeader }]}>
                        <Text style={[styles.cardTitle, { color: colors.text }]}>🚚 Our Fleet</Text>
                    </View>
                    <View style={styles.cardContent}>
                        <Text style={[styles.fleetCount, { color: colors.text }]}>
                            Total Trucks Available: {data.totalTrucks}
                        </Text>
                        <Text style={[styles.fleetInfo, { color: colors.textSecondary }]}>{data.fleetInfo}</Text>
                    </View>
                </View>

                {/* Services */}
                <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <View style={[styles.cardHeader, { backgroundColor: colors.cardHeader }]}>
                        <Text style={[styles.cardTitle, { color: colors.text }]}>⭐ Our Services</Text>
                    </View>
                    <View style={styles.cardContent}>
                        {data.services?.map((service, index) => (
                            <Text key={index} style={[styles.serviceItem, { color: colors.textSecondary }]}>
                                • {service}
                            </Text>
                        ))}
                    </View>
                </View>

                {/* Contact Info */}
                <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <View style={[styles.cardHeader, { backgroundColor: colors.cardHeader }]}>
                        <Text style={[styles.cardTitle, { color: colors.text }]}>📞 Contact Us</Text>
                    </View>
                    <View style={styles.cardContent}>
                        <Text style={[styles.contactItem, { color: colors.textSecondary }]}>
                            📧 Email: contact@pandurangtransport.com
                        </Text>
                        <Text style={[styles.contactItem, { color: colors.textSecondary }]}>
                            📱 Phone: +91 XXXXXXXXXX
                        </Text>
                        <Text style={[styles.contactItem, { color: colors.textSecondary }]}>
                            📍 Location: Your City, State
                        </Text>
                    </View>
                </View>

                {/* Closing */}
                <Text style={[styles.closingText, { color: colors.accent }]}>
                    Your goods, our responsibility 🚚
                </Text>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    loadingContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    container: {
        flex: 1,
    },
    heroContainer: {
        height: 220,
        justifyContent: "flex-end",
    },
    heroOverlay: {
        paddingVertical: 20,
        paddingHorizontal: 16,
    },
    heroTitle: {
        fontSize: 24,
        fontWeight: "800",
        color: "#FFFFFF",
        textAlign: "center",
    },
    heroSubtitle: {
        fontSize: 14,
        color: "#38BDF8",
        textAlign: "center",
        marginTop: 4,
        fontWeight: "600",
    },
    contentContainer: {
        padding: 20,
    },
    section: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: "700",
        marginBottom: 10,
    },
    descriptionText: {
        fontSize: 16,
        lineHeight: 24,
        textAlign: "justify",
    },
    card: {
        borderRadius: 14,
        marginBottom: 16,
        overflow: "hidden",
        borderWidth: 1,
    },
    cardHeader: {
        paddingVertical: 12,
        paddingHorizontal: 16,
    },
    cardTitle: {
        fontSize: 17,
        fontWeight: "700",
    },
    cardContent: {
        padding: 16,
    },
    fleetCount: {
        fontSize: 16,
        fontWeight: "600",
        marginBottom: 8,
    },
    fleetInfo: {
        fontSize: 15,
        lineHeight: 22,
    },
    serviceItem: {
        fontSize: 15,
        lineHeight: 26,
    },
    contactItem: {
        fontSize: 15,
        lineHeight: 26,
    },
    closingText: {
        fontSize: 16,
        textAlign: "center",
        marginTop: 20,
        fontWeight: "600",
        paddingBottom: 20,
    },
});

