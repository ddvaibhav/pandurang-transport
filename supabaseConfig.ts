import { Alert } from "react-native";
import { createClient } from "@supabase/supabase-js";

// Supabase configuration - get from environment or use defaults
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || "https://cacixlshusinfkjnvdej.supabase.co";
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNhY2l4bHNodXNpbmZram52ZGVqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA4NzU4OTgsImV4cCI6MjA4NjQ1MTg5OH0.K-q70Pf2Jg_c8SOkpZkGBYtm8U-8D4tFgySfSoMufno";

// Initialize Supabase client with global error handler
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false,
    },
    global: {
        headers: {
            "x-application-name": "pandurang-transport",
        },
    },
});

// Log config in development
if (__DEV__) {
    console.log("🔧 Supabase URL:", supabaseUrl);
    console.log("🔑 Supabase Key (first 20 chars):", supabaseAnonKey?.substring(0, 20) + "...");
}

// Helper function to get current timestamp in ISO format
export const getCurrentTimestamp = () => new Date().toISOString();

// Debug function to test Supabase connection
export const testSupabaseConnection = async () => {
    console.log("🧪 Testing Supabase connection...");

    // Test each table
    const tables = ["emis", "payments", "trips", "companies"];

    for (const table of tables) {
        try {
            console.log(`  Testing ${table} table...`);
            const { data, error } = await supabase
                .from(table)
                .select("*")
                .limit(1);

            if (error) {
                console.error(`  ❌ ${table} error:`, error);
            } else {
                console.log(`  ✅ ${table} accessible, got ${data?.length || 0} rows`);
            }
        } catch (err) {
            console.error(`  ❌ ${table} exception:`, err);
        }
    }
};

// Generic fetch with error handling
export const fetchWithErrorHandling = async (tableName: string, options?: any) => {
    console.log(`📊 Fetching from ${tableName}...`);
    const result = await supabase
        .from(tableName)
        .select(options?.select || "*")
        .order(options?.order || "created_at", { ascending: false });

    if (result.error) {
        console.error(`❌ Error fetching ${tableName}:`, result.error);
        Alert.alert(
            "Database Error",
            `Failed to fetch from ${tableName}: ${result.error.message}`
        );
    }

    return result;
};

