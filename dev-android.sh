#!/bin/bash
# ==============================================================================
# ANDROID DEVELOPMENT WITH LIVE RELOAD
# ==============================================================================
# Purpose: Run Android app in development mode with live reload
#
# What it does:
# 1. Checks if Android emulator/device is running
# 2. Gets host machine's local network IP address
# 3. Runs Capacitor with live reload pointing to dev server
# 4. Every code save automatically refreshes the app
#
# Prerequisites:
# - Android emulator or physical device must be running
# - RedwoodJS dev server must be running: yarn rw dev
# - ADB (Android Debug Bridge) must be installed
#
# Usage: ./dev-android.sh
# ==============================================================================

# Exit immediately if any command fails (error handling)
set -e

# ==============================================================================
# STEP 1: Check if Android emulator or device is running
# ==============================================================================
# Path to Android Debug Bridge (adb) tool
ADB="/Users/majzikbenceiMac/Library/Android/sdk/platform-tools/adb"

# Get list of connected devices and count them
# - $ADB devices: Lists all connected Android devices
# - grep -v "List of devices": Exclude header line
# - grep -v "^$": Exclude empty lines
# - wc -l: Count number of lines (= number of devices)
DEVICES=$($ADB devices | grep -v "List of devices" | grep -v "^$" | wc -l)

# If no devices found, show error and exit
if [ "$DEVICES" -eq 0 ]; then
  echo "❌ Error: No running Android emulator or device found!"
  echo ""
  echo "💡 Solution:"
  echo "   1. Open Android Studio"
  echo "   2. Go to Tools → Device Manager"
  echo "   3. Start an emulator"
  echo "   4. Run this script again"
  echo ""
  exit 1
fi

echo "✅ Android emulator is running"

# ==============================================================================
# STEP 2: Get host machine's local network IP address
# ==============================================================================
# Why: Android emulator needs to connect to dev server on host machine
# - ifconfig: Network interface configuration tool
# - grep "inet ": Find lines with IPv4 addresses
# - grep -v 127.0.0.1: Exclude localhost
# - awk '{print $2}': Extract second column (the IP address)
# - head -1: Take first match
# Example result: 192.168.1.100
HOST_IP=$(ifconfig | grep "inet " | grep -v 127.0.0.1 | awk '{print $2}' | head -1)

# Display information to user
echo "🌐 Host IP address: $HOST_IP"
echo "🚀 RedwoodJS dev server must be running: yarn rw dev"
echo ""
echo "⏳ Running Capacitor in live reload mode..."
echo "   The app loads code from the live dev server"
echo "   Every save automatically refreshes the app!"
echo ""

# ==============================================================================
# STEP 3: Run Capacitor with live reload
# ==============================================================================
# CAP_SERVER_URL: Environment variable tells Capacitor where dev server is
# - http://$HOST_IP:8910: RedwoodJS dev server address
# - Port 8910: Default RedwoodJS dev server port
# - npx cap run android: Run Capacitor Android project
#
# How it works:
# 1. Capacitor builds and installs the app on Android device
# 2. Instead of loading from local files, app connects to dev server
# 3. Every code change triggers automatic reload in the app
CAP_SERVER_URL="http://$HOST_IP:8910" npx cap run android

echo "✅ Done!"
