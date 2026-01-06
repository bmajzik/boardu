#!/bin/bash
# ==============================================================================
# IOS PRODUCTION BUILD AND INSTALL
# ==============================================================================
# Purpose: Build production version of iOS app and install on simulator
#
# What it does:
# 1. Builds production web bundle (optimized, minified)
# 2. Copies web files to iOS assets directory
# 3. Builds iOS app with Xcode
# 4. Finds or boots an iOS simulator
# 5. Installs app on simulator
# 6. Launches the app
#
# Prerequisites:
# - macOS with Xcode installed
# - iOS Simulator available
#
# Usage: ./rebuild-ios.sh
#
# Use cases:
# - Testing production build locally before App Store release
# - Verifying optimizations and bundle size
# - Final QA testing before deployment
# ==============================================================================

# Exit immediately if any command fails (error handling)
set -e

# ==============================================================================
# STEP 1: Build production web bundle
# ==============================================================================
echo "🔨 Building web production bundle..."
# yarn rw build web: Builds optimized production version
# - Minifies JavaScript and CSS
# - Optimizes images and assets
# - Creates static files in web/dist/
# - Removes source maps and debug code
yarn rw build web

# ==============================================================================
# STEP 2: Copy web files to iOS assets directory
# ==============================================================================
echo "📦 Copying files to iOS assets..."

# Delete old assets to ensure clean build
# ios/App/App/public/: Where Capacitor stores web files
# - This directory gets bundled into the iOS app
# - Must be cleaned to remove stale files
rm -rf ios/App/App/public/*

# Copy new production build to iOS assets
# web/dist/*: Production web bundle (HTML, JS, CSS, images)
# Copies all files recursively to iOS assets directory
cp -r web/dist/* ios/App/App/public/

# ==============================================================================
# STEP 3: Build iOS app with Xcode
# ==============================================================================
echo "📱 Building iOS app with Xcode..."
# Navigate to iOS project directory
cd ios/App

# Build the app using xcodebuild command
# xcodebuild: Xcode's command-line build tool
# Parameters:
#   -workspace App.xcworkspace: Use workspace (not project, because of CocoaPods)
#   -scheme App: Build scheme name (defined in Xcode)
#   -configuration Debug: Debug build (faster, includes debugging symbols)
#   -sdk iphonesimulator: Build for iOS Simulator (not physical device)
#   -derivedDataPath build: Output directory for build artifacts
#   -allowProvisioningUpdates: Auto-update provisioning profiles if needed
#   build: Command to execute (build the app)
#
# Output: Creates App.app at build/Build/Products/Debug-iphonesimulator/
xcodebuild \
  -workspace App.xcworkspace \
  -scheme App \
  -configuration Debug \
  -sdk iphonesimulator \
  -derivedDataPath build \
  -allowProvisioningUpdates \
  build

# ==============================================================================
# STEP 4: Find or boot an iOS simulator
# ==============================================================================
echo "🔍 Available iOS simulators:"
# List simulators that are either booted or are iPhone devices
# xcrun simctl list devices: Lists all available simulators
# grep "Booted\|iPhone": Show only booted simulators or iPhones
xcrun simctl list devices | grep "Booted\|iPhone"

# Find a booted (running) simulator
# grep "Booted": Find simulators that are currently running
# head -1: Take first match
# grep -oE '[UUID]': Extract simulator UUID using regex pattern
# UUID format: 8-4-4-4-12 hexadecimal characters (e.g., 12345678-1234-1234-1234-123456789ABC)
BOOTED_DEVICE=$(xcrun simctl list devices | grep "Booted" | head -1 | grep -oE '[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}')

# If no booted simulator found, boot one
if [ -z "$BOOTED_DEVICE" ]; then
  echo "⚠️  No booted simulator found. Booting one..."

  # Find an available iPhone simulator
  # grep "iPhone": Find iPhone simulators
  # grep -v "unavailable": Exclude unavailable simulators
  # head -1: Take first match
  # Extract UUID with same regex pattern
  DEVICE=$(xcrun simctl list devices | grep "iPhone" | grep -v "unavailable" | head -1 | grep -oE '[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}')

  # If no iPhone simulator found at all, error out
  if [ -z "$DEVICE" ]; then
    echo "❌ No iPhone simulator found!"
    exit 1
  fi

  # Boot the simulator
  echo "📲 Booting simulator: $DEVICE"
  xcrun simctl boot "$DEVICE"

  # Wait 3 seconds for simulator to fully boot
  sleep 3

  # Use this newly booted device
  BOOTED_DEVICE=$DEVICE
fi

echo "📲 Simulator ID: $BOOTED_DEVICE"

# ==============================================================================
# STEP 5: Install app on simulator
# ==============================================================================
# Path to built app bundle
APP_PATH="build/Build/Products/Debug-iphonesimulator/App.app"
echo "📦 Installing app: $APP_PATH"

# Install the app on the booted simulator
# xcrun simctl install: Installs an app bundle
# $BOOTED_DEVICE: Target simulator UUID
# $APP_PATH: Path to .app bundle to install
xcrun simctl install "$BOOTED_DEVICE" "$APP_PATH"

# ==============================================================================
# STEP 6: Launch the app
# ==============================================================================
echo "🚀 Launching app..."
# xcrun simctl launch: Launches an app on simulator
# $BOOTED_DEVICE: Target simulator UUID
# com.boardu.app: App's bundle identifier (from capacitor.config.ts)
xcrun simctl launch "$BOOTED_DEVICE" com.boardu.app

echo "✅ Done! New code is running on iOS simulator."
