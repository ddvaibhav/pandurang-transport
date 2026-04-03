import { View, Text, TouchableOpacity, Platform, StyleSheet } from "react-native";
import { router, usePathname } from "expo-router";

export default function Footer() {
    const path = usePathname();

    const tabs = [
        {
            label: "Home",
            route: "/" as const,
            icon: "🏠",
            iconActive: "🏠",
        },
        {
            label: "Trips",
            route: "/Trips" as const,
            icon: "🛣️",
            iconActive: "🛣️",
        },
        {
            label: "EMI",
            route: "/EMI" as const,
            icon: "💰",
            iconActive: "💰",
        },
        {
            label: "Payment",
            route: "/Payment" as const,
            icon: "💳",
            iconActive: "💳",
        },
        {
            label: "About",
            route: "/aboutus" as const,
            icon: "👨‍✈️",
            iconActive: "👨‍✈️",
        },
    ];

    return (
        <View style={styles.footerContainer}>
            {tabs.map((tab) => {
                const active = path === tab.route;

                return (
                    <TouchableOpacity
                        key={tab.route}
                        onPress={() => router.push(tab.route)}
                        activeOpacity={0.7}
                        style={styles.tabItem}
                    >
                        <View style={styles.iconWrapper}>
                            <Text style={[styles.icon, {
                                opacity: active ? 1 : 0.6,
                            }]}>
                                {active ? tab.iconActive : tab.icon}
                            </Text>
                            {active && (
                                <View style={styles.iconGlow} />
                            )}
                        </View>
                        <Text
                            style={[
                                styles.label,
                                {
                                    color: active ? "#38BDF8" : "#94A3B8",
                                    fontWeight: active ? "700" : "500",
                                }
                            ]}
                        >
                            {tab.label}
                        </Text>
                        {active && (
                            <View style={styles.activeIndicator} />
                        )}
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    footerContainer: {
        flexDirection: "row",
        justifyContent: "space-around",
        alignItems: "center",
        paddingTop: 12,
        paddingBottom: Platform.OS === "ios" ? 28 : 20,
        height: Platform.OS === "ios" ? 85 : 75,
        backgroundColor: "#020617",
        borderTopWidth: 1,
        borderTopColor: "rgba(255,255,255,0.08)",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: Platform.OS === "android" ? 8 : 0,
    },
    tabItem: {
        alignItems: "center",
        paddingHorizontal: 8,
        paddingVertical: 4,
        minWidth: 60,
    },
    iconWrapper: {
        position: "relative",
        alignItems: "center",
        justifyContent: "center",
    },
    icon: {
        fontSize: 22,
        textAlign: "center",
    },
    iconGlow: {
        position: "absolute",
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: "rgba(56, 189, 248, 0.2)",
        zIndex: -1,
    },
    label: {
        fontSize: 11,
        marginTop: 4,
        letterSpacing: 0.3,
    },
    activeIndicator: {
        position: "absolute",
        bottom: -8,
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: "#38BDF8",
    },
});

