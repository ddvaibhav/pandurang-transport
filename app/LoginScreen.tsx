import React, { useState } from "react";
import {
    View,
    Text,
    TextInput,
    StyleSheet,
    Alert,
    Image,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";

const FIXED_PIN = "977697";

export default function LoginScreen() {
    const [pin, setPin] = useState("");
    const router = useRouter();

    const handlePinChange = async (value: string) => {
        setPin(value);

        // auto check when 6 digits entered
        if (value.length === 6) {
            if (value === FIXED_PIN) {
                await AsyncStorage.setItem("LOGGED_IN", "true");
                router.replace("/");
            } else {
                Alert.alert("Wrong PIN", "Invalid PIN entered");
                setPin("");
            }
        }
    };

    return (
        <View style={styles.container}>
            {/* LOGO */}
            <Image
                source={require("../assets/logo.png")} // 👉 तुझा logo path
                style={styles.logo}
                resizeMode="contain"
            />

            {/* TITLE */}
            <Text style={styles.title}>Secure Login</Text>

            {/* PIN INPUT */}
            <TextInput
                value={pin}
                onChangeText={handlePinChange}
                placeholder="Enter 6 digit PIN"
                keyboardType="numeric"
                maxLength={6}
                secureTextEntry
                style={styles.input}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#0F172A",
        justifyContent: "center",
        alignItems: "center",
        padding: 20,
    },
    logo: {
        width: 140,
        height: 140,
        marginBottom: 20,
    },
    title: {
        color: "#fff",
        fontSize: 22,
        fontWeight: "800",
        marginBottom: 20,
    },
    input: {
        width: "80%",
        backgroundColor: "#fff",
        borderRadius: 12,
        padding: 14,
        fontSize: 18,
        textAlign: "center",
        letterSpacing: 6,
    },
});
