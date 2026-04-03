import { View, Text, Platform, StatusBar, StyleSheet, TouchableOpacity } from "react-native";
import { usePathname } from "expo-router";
import { HeaderLogo } from "./LogoIcon";
import { useTheme } from "../context/ThemeContext";

export default function Header() {
    const path = usePathname();
    const { theme, toggleTheme } = useTheme();
    const isLight = theme === "light";

    const pageTitles: Record<string, string> = {
        "/": "Home",
        "/Trips": "Trips",
        "/EMI": "EMI",
        "/aboutus": "About Us",
        "/Payment": "Payments",
    };

    return (
        <View style={styles.headerContainer}>
            <View style={styles.leftSection}>
                <HeaderLogo showText={true} pageName={pageTitles[path] || ""} />
            </View>
            <View style={styles.rightSection}>
                <TouchableOpacity onPress={toggleTheme} style={styles.themeButton} activeOpacity={0.8}>
                    <Text style={styles.themeIcon}>{isLight ? "🌙" : "☀️"}</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    headerContainer: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 16,
        paddingTop: Platform.OS === "ios" ? 50 : (StatusBar.currentHeight || 0) + 12,
        paddingBottom: 12,
        backgroundColor: "#020617",
        borderBottomWidth: 1,
        borderBottomColor: "rgba(255,255,255,0.08)",
        shadowColor: "#000",
        shadowOpacity: 0.35,
        shadowRadius: 6,
        elevation: 8,
    },
    leftSection: {
        flex: 1,
    },
    rightSection: {
        width: 50,
        alignItems: "flex-end",
    },
    themeButton: {
        padding: 8,
        borderRadius: 20,
        backgroundColor: "rgba(255,255,255,0.1)",
    },
    themeIcon: {
        fontSize: 20,
    },
});
