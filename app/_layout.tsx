import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { StyleSheet, View } from "react-native";
import Footer from "./components/Footer";
import Header from "./components/Header";
import { ThemeProvider } from "./context/ThemeContext";

export default function RootLayout() {
  return (
    <ThemeProvider>
      <StatusBar style="light" />
      <View style={styles.container}>
        <Header />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: "slide_from_right",
            contentStyle: { backgroundColor: "#0F172A" }
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="Trips" />
          <Stack.Screen name="EMI" />
          <Stack.Screen name="Payment" />
          <Stack.Screen name="payment-records" />
          <Stack.Screen name="aboutus" />
          <Stack.Screen name="LoginScreen" />
        </Stack>
        <Footer />
      </View>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
  },
});
