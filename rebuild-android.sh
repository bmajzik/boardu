#!/bin/bash
# ==============================================================================
# ANDROID PRODUCTION BUILD AND INSTALL
# ==============================================================================
# Purpose: Build production version of Android app and install on emulator
#
# What it does:
# 1. Checks if Android emulator/device is running
# 2. Builds production web bundle (optimized, minified)
# 3. Copies web files to Android assets directory
# 4. Builds Android APK with Gradle
# 5. Installs APK on device
# 6. Launches the app
#
# Prerequisites:
# - Android emulator or physical device must be running
# - Gradle and Android SDK must be installed
#
# Usage: ./rebuild-android.sh
#
# Use cases:
# - Testing production build locally before App Store release
# - Verifying optimizations and bundle size
# - Final QA testing before deployment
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
# STEP 2: Build production web bundle
# ==============================================================================
echo "🔨 Building web production bundle..."
# yarn rw build web: Builds optimized production version
# - Minifies JavaScript and CSS
# - Optimizes images and assets
# - Creates static files in web/dist/
# - Removes source maps and debug code
yarn rw build web

# ==============================================================================
# STEP 3: Copy web files to Android assets directory
# ==============================================================================
echo "📦 Copying files to Android assets..."

# Delete old assets to ensure clean build
# android/app/src/main/assets/public/: Where Capacitor stores web files
# - This directory gets bundled into the APK
# - Must be cleaned to remove stale files
rm -rf android/app/src/main/assets/public/*

# Copy new production build to Android assets
# web/dist/*: Production web bundle (HTML, JS, CSS, images)
# Copies all files recursively to Android assets directory
cp -r web/dist/* android/app/src/main/assets/public/

# ==============================================================================
# STEP 4: Build and install Android APK
# ==============================================================================
echo "📱 Building and installing Android APK..."
# Navigate to Android project directory
cd android

# Run Gradle build task
# ./gradlew installDebug:
# - Builds debug APK (signed with debug key)
# - Automatically installs APK on connected device
# - Creates APK at: android/app/build/outputs/apk/debug/app-debug.apk
./gradlew installDebug

# ==============================================================================
# STEP 5: Restart the app with new code
# ==============================================================================
echo "🚀 Restarting app..."

# Force stop the app if it's running
# am force-stop: Android Activity Manager command
# com.boardu.app: App's package ID (from capacitor.config.ts)
/Users/majzikbenceiMac/Library/Android/sdk/platform-tools/adb shell am force-stop com.boardu.app

# Wait 1 second to ensure app fully stopped
sleep 1

# Launch the app
# am start: Start an Activity
# -n: Specify component name (package/activity)
# com.boardu.app.MainActivity: Main activity to launch
/Users/majzikbenceiMac/Library/Android/sdk/platform-tools/adb shell am start -n com.boardu.app/com.boardu.app.MainActivity

echo "✅ Done! New code is running on the emulator."
