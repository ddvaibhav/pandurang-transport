import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  ImageBackground,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as Animatable from "react-native-animatable";
// import AdBanner from "../components/AdBanner";
import { supabase } from "../supabaseConfig";

const { width } = Dimensions.get("window");

const features = [
  {
    name: "Trips",
    icon: "🚛",
    route: "/Trips" as const,
    gradient: ["#3B82F6", "#1D4ED8"],
    shadowColor: "#3B82F6",
  },
  {
    name: "EMI",
    icon: "💰",
    route: "/EMI" as const,
    gradient: ["#10B981", "#059669"],
    shadowColor: "#10B981",
  },
  {
    name: "About Us",
    icon: "👨‍✈️",
    route: "/aboutus" as const,
    gradient: ["#8B5CF6", "#6D28D9"],
    shadowColor: "#8B5CF6",
  },
  {
    name: "Payment",
    icon: "💳",
    route: "/Payment" as const,
    gradient: ["#F59E0B", "#D97706"],
    shadowColor: "#F59E0B",
  },
];

const services = [
  { title: "Real-time Tracking", subtitle: "Track your shipments live", icon: "📍" },
  { title: "Secure Payments", subtitle: "100% secure transactions", icon: "🔐" },
  { title: "24/7 Support", subtitle: "Round the clock assistance", icon: "📞" },
  { title: "Nationwide Delivery", subtitle: "Pan India coverage", icon: "🌍" },
];

export default function Home() {
  const [userName, setUserName] = useState("Transporter");
  const [activeTrips, setActiveTrips] = useState<number>(0);
  const [totalTripsEarnings, setTotalTripsEarnings] = useState<number>(0);
  const [emiPending, setEmiPending] = useState<number>(0);
  const [paymentPending, setPaymentPending] = useState<number>(0);
  const [paymentReceived, setPaymentReceived] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState("");
  const [currentDay, setCurrentDay] = useState("");
  const [isOnline, setIsOnline] = useState(true);
  const [serverConnected, setServerConnected] = useState(false);

  // Monitor network status
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const online = state.isConnected ?? false;
      setIsOnline(online);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const getUserData = async () => {
      try {
        const userData = await AsyncStorage.getItem("USER_DATA");
        if (userData) {
          const parsed = JSON.parse(userData);
          setUserName(parsed.name || "Transporter");
        }
      } catch (error) {
        console.log("Error fetching user data:", error);
      }
    };
    getUserData();
  }, []);

  useEffect(() => {
    // Set current date and day
    const date = new Date();
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    setCurrentDay(days[date.getDay()]);
    setCurrentDate(`${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`);
  }, []);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);

        // Check network status first
        const netInfo = await NetInfo.fetch();
        if (!netInfo.isConnected) {
          setIsOnline(false);
          setServerConnected(false);
          setLoading(false);
          return;
        }

        // Fetch Active Trips count and total earnings - use count property from Supabase result
        const { count: tripsCount, data: tripsData, error: tripsError } = await supabase
          .from("trips")
          .select("id, total", { count: "exact" });

        if (tripsError) {
          console.error("Error fetching trips:", tripsError);
          setServerConnected(false);
        } else {
          setActiveTrips(tripsCount || 0);
          // Calculate total earnings from all trips
          const totalEarnings = (tripsData || []).reduce((sum, trip) => sum + (Number(trip.total) || 0), 0);
          setTotalTripsEarnings(totalEarnings);
          setServerConnected(true);
        }

        // Fetch EMI Pending total
        const { data: emiData, error: emiError } = await supabase
          .from("emis")
          .select("emiamount")
          .eq("status", "pending");

        if (emiError) {
          console.error("Error fetching EMI:", emiError);
        } else if (emiData) {
          const totalEmi = emiData.reduce((sum, item) => sum + (Number(item.emiamount) || 0), 0);
          setEmiPending(totalEmi);
        }

        // Fetch Payment Pending and Received totals
        try {
          const { data: paymentData, error: paymentError } = await supabase
            .from("payments")
            .select("amount, status");

          if (paymentError) {
            console.error("Error fetching payments:", paymentError);
            Alert.alert("Dashboard Error", `Payments data unavailable:\n${paymentError.message}\n\nCode: ${paymentError.code || 'N/A'}`);
            setPaymentPending(0);
            setPaymentReceived(0);
          } else if (paymentData) {
            const pending = paymentData.filter(p => p.status === "pending").reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
            const received = paymentData.filter(p => p.status === "received").reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
            setPaymentPending(pending);
            setPaymentReceived(received);
          }
        } catch (e) {
          console.error("Dashboard payments fetch error:", e);
          Alert.alert("Connection Error", "Payments dashboard unavailable.");
          setPaymentPending(0);
          setPaymentReceived(0);
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
        setServerConnected(false);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Format number to Indian currency format (Lakhs)
  const formatCurrency = (value: number) => {
    if (value >= 100000) {
      return `₹${(value / 100000).toFixed(1)}L`;
    } else if (value >= 1000) {
      return `₹${(value / 1000).toFixed(1)}K`;
    }
    return `₹${value.toLocaleString()}`;
  };

  return (
    <ImageBackground
      source={require("../assets/transport-bg.png")}
      resizeMode="cover"
      style={styles.container}
    >
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* Premium Gradient Overlay */}
      <LinearGradient
        colors={[
          "rgba(15, 23, 42, 0.95)",
          "rgba(15, 23, 42, 0.85)",
          "rgba(15, 23, 42, 0.75)",
          "rgba(15, 23, 42, 0.9)",
        ]}
        style={StyleSheet.absoluteFillObject}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Offline Banner */}
        {!isOnline && (
          <View style={styles.offlineBanner}>
            <Text style={styles.offlineText}>📴 Offline Mode - Connect to internet to sync data</Text>
          </View>
        )}

        {/* Server Connection Banner */}
        {isOnline && !serverConnected && !loading && (
          <View style={styles.serverBanner}>
            <Text style={styles.serverText}>⚠️ Server not connected - Data will sync when online</Text>
          </View>
        )}

        {/* Hero Section with Date/Day */}
        <Animatable.View animation="fadeInDown" duration={800}>
          {/* Date and Day on the side */}
          <View style={styles.dateContainer}>
            <Text style={styles.dayText}>{currentDay}</Text>
            <Text style={styles.dateText}>{currentDate}</Text>
          </View>

          {/* Welcome Badge */}
          <View style={styles.welcomeBadge}>
            <View style={styles.badgeDot} />
            <Text style={styles.badgeText}>Welcome Back</Text>
          </View>

          {/* Main Title */}
          <Text style={styles.mainTitle}>
            Hello, <Text style={styles.highlightText}>{userName}</Text>
          </Text>

          {/* Subtitle */}
          <Text style={styles.subtitle}>
            Manage your transport business with ease
          </Text>
        </Animatable.View>

        {/* Quick Stats Cards */}
        <Animatable.View animation="fadeInUp" delay={200} duration={600} style={styles.statsSection}>

          {/* Dashboard Header */}
          <Text style={styles.dashboardTitle}>📊 Dashboard Overview</Text>

          {/* First Row - Payment and EMI */}
          <View style={styles.statsRow}>
            {/* Payment Pending Card */}
            <TouchableOpacity style={styles.statCard} onPress={() => router.push("/Payment")} activeOpacity={0.8}>
              <LinearGradient
                colors={["#F59E0B", "#D97706"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.statGradient}
              >
                <View style={styles.statHeader}>
                  <Text style={styles.statIcon}>💳</Text>
                  <View style={styles.statBadge}>
                    <Text style={styles.statBadgeText}>Payment</Text>
                  </View>
                </View>
                <View style={styles.statInfo}>
                  {loading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Text style={styles.statValue}>{formatCurrency(paymentPending)}</Text>
                      <Text style={styles.statLabel}>Pending</Text>
                    </>
                  )}
                </View>
              </LinearGradient>
            </TouchableOpacity>

            {/* EMI Pending Card */}
            <TouchableOpacity style={styles.statCard} onPress={() => router.push("/EMI")} activeOpacity={0.8}>
              <LinearGradient
                colors={["#10B981", "#059669"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.statGradient}
              >
                <View style={styles.statHeader}>
                  <Text style={styles.statIcon}>💵</Text>
                  <View style={[styles.statBadge, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                    <Text style={styles.statBadgeText}>EMI</Text>
                  </View>
                </View>
                <View style={styles.statInfo}>
                  {loading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Text style={styles.statValue}>{formatCurrency(emiPending)}</Text>
                      <Text style={styles.statLabel}>Pending</Text>
                    </>
                  )}
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Second Row - Trips */}
          <View style={styles.statsRowCenter}>
            <TouchableOpacity style={[styles.statCard, styles.statCardWide]} onPress={() => router.push("/Trips")} activeOpacity={0.8}>
              <LinearGradient
                colors={["#3B82F6", "#1D4ED8"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.statGradient}
              >
                <View style={styles.statHeader}>
                  <Text style={styles.statIcon}>🚛</Text>
                  <View style={[styles.statBadge, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                    <Text style={styles.statBadgeText}>Trips</Text>
                  </View>
                </View>
                <View style={styles.statInfo}>
                  {loading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Text style={styles.statValue}>{activeTrips}</Text>
                      <Text style={styles.statLabel}>Total Trips</Text>
                      <Text style={styles.statSubLabel}>Earnings: {formatCurrency(totalTripsEarnings)}</Text>
                    </>
                  )}
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Third Row - Quick Summary */}
          <View style={styles.summaryRow}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryIcon}>✅</Text>
              <View style={styles.summaryInfo}>
                <Text style={styles.summaryValue}>{formatCurrency(paymentReceived)}</Text>
                <Text style={styles.summaryLabel}>Payment Received</Text>
              </View>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryIcon}>⚡</Text>
              <View style={styles.summaryInfo}>
                <Text style={styles.summaryValue}>{formatCurrency(paymentPending + emiPending)}</Text>
                <Text style={styles.summaryLabel}>Total Pending</Text>
              </View>
            </View>
          </View>
        </Animatable.View>
        {/* Tagline */}
        <Animatable.Text
          animation="fadeIn"
          delay={400}
          duration={600}
          style={styles.tagline}
        >
          Reliable • Safe • On Time
        </Animatable.Text>

        {/* Feature Cards Section */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.featureGrid}>
          {features.map((item, index) => (
            <Animatable.View
              key={item.name}
              animation="fadeInUp"
              delay={500 + index * 100}
              duration={500}
              style={styles.featureWrapper}
            >
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => router.push(item.route)}
                style={styles.featureCard}
              >
                {/* Glassmorphism Background */}
                <LinearGradient
                  colors={["rgba(255,255,255,0.1)", "rgba(255,255,255,0.05)"]}
                  style={StyleSheet.absoluteFillObject}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                />

                {/* Icon with Glow */}
                <View style={[styles.iconGlow, { shadowColor: item.shadowColor }]}>
                  <View style={[styles.iconContainer, { backgroundColor: item.gradient[0] + "20" }]}>
                    <Text style={styles.featureIcon}>{item.icon}</Text>
                  </View>
                </View>

                <Text style={styles.featureText}>{item.name}</Text>

                {/* Hover Indicator */}
                <View style={styles.cardIndicator} />
              </TouchableOpacity>
            </Animatable.View>
          ))}
        </View>

        {/* Services Highlights */}
        <Text style={styles.sectionTitle}>Our Services</Text>
        <Animatable.View animation="fadeInUp" delay={900} duration={600}>
          <View style={styles.servicesContainer}>
            {services.map((service, index) => (
              <View key={index} style={styles.serviceItem}>
                <View style={styles.serviceIcon}>
                  <Text>{service.icon}</Text>
                </View>
                <View style={styles.serviceText}>
                  <Text style={styles.serviceTitle}>{service.title}</Text>
                  <Text style={styles.serviceSubtitle}>{service.subtitle}</Text>
                </View>
              </View>
            ))}
          </View>
        </Animatable.View>

        {/* PCM Banner */}
        <Animatable.View
          animation="fadeInUp"
          delay={1000}
          duration={800}
          style={styles.bannerWrapper}
        >
          <ImageBackground
            source={require("../assets/Home_banner.png")}
            resizeMode="contain"
            style={styles.pcmBanner}
            imageStyle={styles.bannerImage}
          >
            {/* <View style={styles.bannerOverlay}>
              <Text style={styles.bannerText}>Premium Transport Solutions</Text>
              <Text style={styles.bannerSubtext}>Since 1995</Text>
            </View> */}
          </ImageBackground>
        </Animatable.View>

        {/* Developer Footer */}
        <Animatable.View
          animation="fadeIn"
          delay={1200}
          duration={600}
          style={styles.developerFooter}
        >
          <View style={styles.footerLine} />
          <Text style={styles.developerText}>
            Designed by <Text style={styles.developerName}>Vaibhav Daspute</Text> ©
          </Text>
        </Animatable.View>

        {/* Ad Banner - Shows at bottom when scrolling */}
        {/* <AdBanner /> */}

        {/* Bottom Spacing */}
        <View style={styles.bottomSpacing} />
      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: Platform.OS === "android" ? 50 : 60,
    paddingBottom: 20,
  },

  // Date Container
  dateContainer: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    marginBottom: 16,
  },
  dayText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#38BDF8",
    marginRight: 8,
  },
  dateText: {
    fontSize: 14,
    color: "#94A3B8",
  },

  // Hero Section
  welcomeBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "rgba(56, 189, 248, 0.15)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.3)",
    marginBottom: 16,
  },
  badgeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#38BDF8",
    marginRight: 8,
  },
  badgeText: {
    fontSize: 12,
    color: "#38BDF8",
    fontWeight: "600",
    letterSpacing: 0.5,
  },

  mainTitle: {
    fontSize: 32,
    fontWeight: "800",
    color: "#F8FAFC",
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  highlightText: {
    color: "#38BDF8",
  },
  subtitle: {
    fontSize: 15,
    color: "#94A3B8",
    marginBottom: 24,
    letterSpacing: 0.3,
  },

  // Stats Cards
  statsSection: {
    marginBottom: 24,
  },
  dashboardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#94A3B8",
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
    gap: 10,
  },
  statsRowCenter: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 10,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    overflow: "hidden",
  },
  statCardWide: {
    maxWidth: "48%",
  },
  statGradient: {
    padding: 16,
  },
  statHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  statIcon: {
    fontSize: 28,
  },
  statBadge: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statBadgeText: {
    fontSize: 10,
    color: "#FFFFFF",
    fontWeight: "600",
  },
  statInfo: {
    flex: 1,
  },
  statValue: {
    fontSize: 22,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  statLabel: {
    fontSize: 12,
    color: "rgba(255,255,255,0.8)",
    marginTop: 2,
  },
  statSubLabel: {
    fontSize: 11,
    color: "rgba(255,255,255,0.6)",
    marginTop: 4,
  },

  // Summary Row
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  summaryCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  summaryIcon: {
    fontSize: 24,
    marginRight: 10,
  },
  summaryInfo: {
    flex: 1,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  summaryLabel: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 2,
  },

  // Tagline
  tagline: {
    fontSize: 14,
    color: "#CBD5F5",
    textAlign: "center",
    marginBottom: 28,
    letterSpacing: 1,
    fontWeight: "500",
  },

  // Section Title
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#F8FAFC",
    marginBottom: 16,
    letterSpacing: 0.3,
  },

  // Feature Cards
  featureGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 28,
  },
  featureWrapper: {
    width: (width - 56) / 2,
    marginBottom: 16,
  },
  featureCard: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    height: 140,
    justifyContent: "center",
    overflow: "hidden",
  },
  iconGlow: {
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  featureIcon: {
    fontSize: 28,
  },
  featureText: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: "700",
    color: "#F8FAFC",
    letterSpacing: 0.3,
  },
  cardIndicator: {
    position: "absolute",
    bottom: 0,
    left: "20%",
    right: "20%",
    height: 3,
    backgroundColor: "rgba(56, 189, 248, 0.3)",
    borderRadius: 2,
  },

  // Services Section
  servicesContainer: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    padding: 16,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  serviceItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)",
  },
  serviceIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(56, 189, 248, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  serviceText: {
    flex: 1,
  },
  serviceTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#F8FAFC",
  },
  serviceSubtitle: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 2,
  },

  // PCM Banner
  bannerWrapper: {
    marginBottom: 20,
  },
  pcmBanner: {
    width: "100%",
    height: 180,
    justifyContent: "center",
    alignItems: "center",
  },
  bannerImage: {
    opacity: 0.6,
  },
  bannerOverlay: {
    alignItems: "center",
    marginTop: -20,
  },
  bannerText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#F8FAFC",
    letterSpacing: 0.5,
  },
  bannerSubtext: {
    fontSize: 14,
    color: "#38BDF8",
    marginTop: 4,
    fontWeight: "600",
  },

  // Developer Footer
  developerFooter: {
    alignItems: "center",
    marginTop: 10,
    marginBottom: 20,
  },
  footerLine: {
    width: 100,
    height: 1,
    backgroundColor: "rgba(56, 189, 248, 0.3)",
    marginBottom: 10,
  },
  developerText: {
    fontSize: 12,
    color: "#94A3B8",
    letterSpacing: 0.5,
  },
  developerName: {
    color: "#38BDF8",
    fontWeight: "600",
  },

  // Bottom Spacing
  bottomSpacing: {
    height: 20,
  },

  // Offline Banner
  offlineBanner: {
    backgroundColor: "#F59E0B",
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  offlineText: {
    color: "#000",
    textAlign: "center",
    fontWeight: "600",
  },

  // Server Banner
  serverBanner: {
    backgroundColor: "#EF4444",
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  serverText: {
    color: "#FFF",
    textAlign: "center",
    fontWeight: "600",
  },
});
