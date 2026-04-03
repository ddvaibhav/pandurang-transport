import { View, Text, StyleSheet, Image } from "react-native";

interface LogoIconProps {
    showText?: boolean;
    pageName?: string;
}

export function HeaderLogo({ showText = true, pageName = "" }: LogoIconProps) {
    return (
        <View style={styles.logoContainer}>
            <View style={styles.logoCircle}>
                <Image
                    source={require("../../assets/images/icon.png")}
                    style={styles.logoImage}
                    resizeMode="cover"
                />
            </View>
            {showText && (
                <View style={styles.textContainer}>
                    <Text style={styles.logoText}>PANDURANG TRANSPORT</Text>
                    <Text style={styles.pageText}>{pageName}</Text>
                </View>
            )}
        </View>
    );
}

// Default export for Expo Router compatibility
export default HeaderLogo;

const styles = StyleSheet.create({
    logoContainer: {
        flexDirection: "row",
        alignItems: "center",
    },
    logoCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "#1E293B",
        justifyContent: "center",
        alignItems: "center",
        borderWidth: 2,
        borderColor: "#38BDF8",
        overflow: "hidden",
    },
    logoImage: {
        width: 40,
        height: 40,
    },
    textContainer: {
        marginLeft: 10,
    },
    logoText: {
        fontSize: 16,
        fontWeight: "800",
        color: "#F8FAFC",
        letterSpacing: 1,
    },
    pageText: {
        fontSize: 11,
        color: "#38BDF8",
        fontWeight: "600",
        letterSpacing: 0.5,
        marginTop: 2,
    },
});
